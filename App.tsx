import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen';
import Ballot from './components/Ballot';
import IdentityWizard from './components/IdentityWizard';
import VoteReceipt from './components/VoteReceipt';
import AdminDashboard from './components/AdminDashboard';
import WinnerReveal from './components/WinnerReveal';
import {
  AdminRole,
  Candidate,
  TelegramUserInfo,
  Votes,
  WinnerConfig,
} from './types';
import { APP_LOGO_PATH, CODE_CANDIDATES, DEFAULT_BOT_CONFIG } from './constants';
import {
  fetchPublicBootstrap,
  initTelegramSession,
  SubmitVoteReceipt,
} from './services/apiService';
import { getTelegramContext } from './src/utils/telegram';

type AppView =
  | 'welcome'
  | 'ballot'
  | 'verify'
  | 'receipt'
  | 'winner-reveal'
  | 'admin-dashboard';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('welcome');
  const [loading, setLoading] = useState(true);

  const [candidates, setCandidates] = useState<Candidate[]>(CODE_CANDIDATES);
  const [eventStartTime, setEventStartTime] = useState<string>('');
  const [rulesNotice, setRulesNotice] = useState<string>(DEFAULT_BOT_CONFIG.rulesNotice);
  const [winnerConfig, setWinnerConfig] = useState<WinnerConfig>({
    isAnnounced: false,
    kingId: null,
    queenId: null,
  });

  const [telegramUser, setTelegramUser] = useState<TelegramUserInfo>(
    () => getTelegramContext().telegramUser
  );
  const [selectedVotes, setSelectedVotes] = useState<Votes>({
    male: null,
    female: null,
  });
  const [receipt, setReceipt] = useState<SubmitVoteReceipt | null>(null);

  // Populated automatically by the server only when Telegram ID 1909055711 opens the Web App
  const [adminSession, setAdminSession] = useState<{
    token: string;
    role: AdminRole;
    username: string;
  } | null>(null);
  const [sessionError, setSessionError] = useState<string>('');

  const loadBootstrap = async () => {
    try {
      const data = await fetchPublicBootstrap();
      if (!data || !Array.isArray(data.candidates)) return;

      const safeWinnerConfig: WinnerConfig = {
        isAnnounced: Boolean(data.winnerConfig?.isAnnounced),
        kingId: data.winnerConfig?.kingId ?? null,
        queenId: data.winnerConfig?.queenId ?? null,
      };

      setCandidates(data.candidates);
      if (typeof data.eventStartTime === 'string') {
        setEventStartTime(data.eventStartTime);
      }
      setWinnerConfig(safeWinnerConfig);
      if (data.rulesNotice) setRulesNotice(data.rulesNotice);

      if (safeWinnerConfig.isAnnounced) {
        setView((prev) => (prev === 'admin-dashboard' ? prev : 'winner-reveal'));
      } else {
        setView((prev) => (prev === 'winner-reveal' ? 'welcome' : prev));
      }
    } catch {
      // Keep current state on transient network errors
    } finally {
      setLoading(false);
    }
  };

  const syncTelegramSession = async (autoOpenAdmin: boolean) => {
    try {
      const ctx = getTelegramContext();
      setTelegramUser(ctx.telegramUser);

      const res = await initTelegramSession();
      setSessionError('');
      if (res.telegramUser) {
        setTelegramUser(res.telegramUser);
      }
      if (res.isAdmin && res.adminToken) {
        setAdminSession({
          token: res.adminToken,
          role: res.adminRole || AdminRole.SuperAdmin,
          username:
            res.adminUsername ||
            res.telegramUser?.telegramName ||
            'Admin',
        });
        if (autoOpenAdmin) {
          setView('admin-dashboard');
        }
      } else {
        setAdminSession(null);
        setView((prev) => (prev === 'admin-dashboard' ? 'welcome' : prev));
      }
    } catch (err: any) {
      if (getTelegramContext().isInsideTelegram) {
        setSessionError(err?.message || 'Verification failed');
      }
    }
  };

  useEffect(() => {
    const safetyTimer = setTimeout(() => setLoading(false), 3500);
    Promise.all([loadBootstrap(), syncTelegramSession(true)]);

    const interval = setInterval(loadBootstrap, 8000);
    return () => {
      clearTimeout(safetyTimer);
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center animate-fadeIn">
        <div className="relative flex flex-col items-center">
          <div className="relative w-28 h-28 flex items-center justify-center mb-5">
            <div className="absolute inset-0 rounded-full border-2 border-sky-200/60" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-sky-500 border-r-blue-500 animate-orbit" />
            <div className="absolute inset-2.5 rounded-full border-2 border-transparent border-b-sky-400/80 border-l-sky-300/80 animate-orbitReverse" />
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-14 h-16 object-contain animate-softFloat"
            />
          </div>
          <p className="text-sm font-bold text-slate-900 tracking-tight">
            TU Hmawbi · Fresher Welcome
          </p>
          <p className="text-xs font-medium text-sky-700 mt-1">
            Preparing King & Queen Ballot...
          </p>
          <div className="w-44 h-1.5 bg-sky-100 rounded-full overflow-hidden mt-4 border border-sky-200/50">
            <div className="h-full w-1/2 bg-gradient-to-r from-sky-400 via-blue-500 to-sky-400 rounded-full skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = Boolean(adminSession);

  if (view === 'admin-dashboard' && adminSession) {
    return (
      <AdminDashboard
        adminToken={adminSession.token}
        adminRole={adminSession.role}
        adminUsername={adminSession.username}
        onSwitchToVoting={() =>
          setView(winnerConfig?.isAnnounced ? 'winner-reveal' : 'welcome')
        }
        onSessionExpired={() => syncTelegramSession(true)}
      />
    );
  }

  if (view === 'winner-reveal') {
    return (
      <WinnerReveal
        candidates={candidates}
        kingId={winnerConfig?.kingId ?? null}
        queenId={winnerConfig?.queenId ?? null}
        isAdmin={isAdmin}
        onOpenAdmin={() => setView('admin-dashboard')}
        sessionError={sessionError}
      />
    );
  }

  if (view === 'welcome') {
    return (
      <WelcomeScreen
        telegramUser={telegramUser}
        rulesNotice={rulesNotice}
        onStartVoting={() => setView('ballot')}
        isAdmin={isAdmin}
        onOpenAdmin={() => setView('admin-dashboard')}
        sessionError={sessionError}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Pastel Blue Top Bar */}
      <header className="bg-white/90 backdrop-blur-md border-b border-sky-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (view === 'verify') setView('ballot');
              else setView('welcome');
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{view === 'verify' ? 'Candidates' : 'Welcome'}</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-8 h-9 object-contain shrink-0"
            />
            <span className="font-bold text-sm text-slate-900 truncate">
              TU Hmawbi · King & Queen
            </span>
          </div>

          {isAdmin ? (
            <button
              type="button"
              onClick={() => setView('admin-dashboard')}
              className="min-h-[36px] px-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-800 hover:bg-sky-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          ) : (
            <span className="text-xs text-sky-700 truncate max-w-[110px] shrink-0">
              {telegramUser.telegramUsername || telegramUser.telegramName}
            </span>
          )}
        </div>
      </header>

      <main className="flex-1">
        {view === 'ballot' && (
          <Ballot
            candidates={candidates}
            eventStartTime={eventStartTime}
            initialVotes={selectedVotes}
            onProceedToVerify={(votes) => {
              setSelectedVotes(votes);
              setView('verify');
            }}
          />
        )}

        {view === 'verify' && (
          <IdentityWizard
            votes={selectedVotes}
            candidates={candidates}
            telegramUser={telegramUser}
            onBackToBallot={() => setView('ballot')}
            onVoteSuccess={(r) => {
              setReceipt(r);
              setSelectedVotes({ male: null, female: null });
              setView('receipt');
            }}
          />
        )}

        {view === 'receipt' && receipt && (
          <VoteReceipt receipt={receipt} onBackHome={() => setView('welcome')} />
        )}
      </main>
    </div>
  );
};

export default App;
