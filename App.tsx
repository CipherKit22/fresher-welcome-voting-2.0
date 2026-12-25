import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen';
import Ballot from './components/Ballot';
import IdentityWizard from './components/IdentityWizard';
import VoteReceipt from './components/VoteReceipt';
import AdminDashboard from './components/AdminDashboard';
import WinnerReveal from './components/WinnerReveal';
import { MagicalBackdrop } from './components/HogwartsDecor';
import {
  AdminRole,
  Candidate,
  EventInfoConfig,
  TelegramUserInfo,
  Votes,
  VotingStatusConfig,
  WinnerConfig,
} from './types';
import {
  APP_LOGO_PATH,
  CODE_CANDIDATES,
  DEFAULT_BOT_CONFIG,
  DEFAULT_EVENT_INFO,
} from './constants';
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
  const [loadProgress, setLoadProgress] = useState(0);

  const [candidates, setCandidates] = useState<Candidate[]>(CODE_CANDIDATES);
  const [eventStartTime, setEventStartTime] = useState<string>('');
  const [rulesNotice, setRulesNotice] = useState<string>(DEFAULT_BOT_CONFIG.rulesNotice);
  const [winnerConfig, setWinnerConfig] = useState<WinnerConfig>({
    isAnnounced: false,
    kingId: null,
    queenId: null,
  });
  const [votingStatusConfig, setVotingStatusConfig] = useState<VotingStatusConfig>({
    lockReason: '',
    unlockLabel: '',
    autoNotifyUsers: false,
  });
  const [eventInfoConfig, setEventInfoConfig] = useState<EventInfoConfig>(DEFAULT_EVENT_INFO);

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
      if (data.votingStatusConfig) {
        setVotingStatusConfig(data.votingStatusConfig);
      }
      if (data.eventInfoConfig) {
        setEventInfoConfig(data.eventInfoConfig);
        if (typeof document !== 'undefined' && data.eventInfoConfig.appTitle) {
          document.title = data.eventInfoConfig.appTitle;
        }
      }
      if (data.rulesNotice) setRulesNotice(data.rulesNotice);

      if (safeWinnerConfig.isAnnounced) {
        setView((prev) => (prev === 'admin-dashboard' ? prev : 'winner-reveal'));
      } else {
        setView((prev) => (prev === 'winner-reveal' ? 'welcome' : prev));
      }
    } catch {
      // Keep current state on transient network errors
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
    let cancelled = false;
    let initialReady = false;
    const minDurationMs = 1900;
    const startMs = Date.now();

    const safetyTimer = setTimeout(() => {
      initialReady = true;
    }, 4000);

    Promise.all([loadBootstrap(), syncTelegramSession(true)]).finally(() => {
      initialReady = true;
    });

    const progressTimer = setInterval(() => {
      if (cancelled) return;
      const elapsed = Date.now() - startMs;
      const minRatio = Math.min(1, elapsed / minDurationMs);

      setLoadProgress((prev) => {
        if (initialReady && elapsed >= minDurationMs) {
          return 100;
        }
        const ceiling = initialReady ? 94 : 84;
        const target = Math.min(ceiling, Math.round(minRatio * ceiling));
        return Math.max(prev, target);
      });

      if (initialReady && elapsed >= minDurationMs + 260) {
        clearInterval(progressTimer);
        setLoading(false);
      }
    }, 45);

    const interval = setInterval(loadBootstrap, 8000);
    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      clearInterval(progressTimer);
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center animate-fadeIn">
        <div className="relative flex flex-col items-center">
          <div className="relative w-28 h-28 flex items-center justify-center mb-5">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#d4af37]/35" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#d4af37] border-r-[#9e1b1b] animate-orbit" />
            <div className="absolute inset-2.5 rounded-full border-2 border-transparent border-b-[#2a623d] border-l-[#d4af37] animate-orbitReverse" />
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-14 h-16 object-contain animate-softFloat drop-shadow-[0_0_12px_rgba(212,175,55,0.45)]"
            />
          </div>
          <p className="font-harry text-3xl sm:text-4xl text-[#f5ebd6] tracking-wider drop-shadow-[0_2px_10px_rgba(212,175,55,0.4)]">
            {eventInfoConfig.appTitle}
          </p>
          <p className="text-xs italic text-[#c9b896] mt-1">
            {loadProgress < 100
              ? 'Summoning the Great Hall Ballot...'
              : 'The Great Hall Awaits'}
          </p>
          <div className="w-52 h-2.5 bg-[#141926] rounded-sm overflow-hidden mt-4 border border-[#d4af37]/60 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-[#740001] via-[#d4af37] to-[#1a472a] rounded-xs transition-[width] duration-150 ease-out"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
          <span className="mt-2 font-mono text-[11px] font-semibold text-[#d4af37] tabular-nums">
            {loadProgress}%
          </span>
        </div>
      </div>
    );
  }

  const isAdmin = Boolean(adminSession);
  const isCommittee = adminSession?.role === AdminRole.Committee;
  const isVolunteer = adminSession?.role === AdminRole.Volunteer;
  const isTelegram =
    getTelegramContext().isInsideTelegram || Boolean(telegramUser.isTelegramWebApp);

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
      <div className="relative">
        <MagicalBackdrop />
        <div className="relative z-10">
          <WinnerReveal
            candidates={candidates}
            kingId={winnerConfig?.kingId ?? null}
            queenId={winnerConfig?.queenId ?? null}
            eventInfoConfig={eventInfoConfig}
            isAdmin={isAdmin}
            isCommittee={isCommittee}
            isVolunteer={isVolunteer}
            onOpenAdmin={() => setView('admin-dashboard')}
            sessionError={sessionError}
          />
        </div>
      </div>
    );
  }

  if (view === 'welcome') {
    return (
      <div className="relative">
        <MagicalBackdrop />
        <div className="relative z-10">
          <WelcomeScreen
            telegramUser={telegramUser}
            rulesNotice={rulesNotice}
            eventStartTime={eventStartTime}
            votingStatusConfig={votingStatusConfig}
            eventInfoConfig={eventInfoConfig}
            isTelegram={isTelegram}
            onStartVoting={() => setView('ballot')}
            isAdmin={isAdmin}
            isCommittee={isCommittee}
            isVolunteer={isVolunteer}
            onOpenAdmin={() => setView('admin-dashboard')}
            sessionError={sessionError}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <MagicalBackdrop />
      {/* Compact Hogwarts Top Bar */}
      <header className="bg-[#121622]/94 backdrop-blur-md border-b border-[#d4af37]/45 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (view === 'verify') setView('ballot');
              else setView('welcome');
            }}
            className="min-h-[38px] px-3 rounded-md border border-[#d4af37]/50 bg-[#1a2032] hover:bg-[#232b42] inline-flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-wider text-[#f5ebd6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{view === 'verify' ? 'Candidates' : 'Home'}</span>
          </button>

          <div className="flex items-center justify-end sm:justify-center gap-2 min-w-0 flex-1">
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-7 h-8 object-contain shrink-0 drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]"
            />
            <span className="font-display font-bold text-[13px] sm:text-sm text-[#f5ebd6] truncate tracking-wide uppercase">
              {eventInfoConfig.appTitle}
            </span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setView('admin-dashboard')}
              className="min-h-[36px] px-3 rounded-md bg-[#1a472a] border border-[#d4af37]/70 font-display text-xs font-semibold uppercase tracking-wider text-[#f5ebd6] hover:bg-[#235e37] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>{isVolunteer ? 'Volunteer' : isCommittee ? 'Results' : 'Admin'}</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1">
        {view === 'ballot' && (
          <Ballot
            candidates={candidates}
            eventStartTime={eventStartTime}
            votingStatusConfig={votingStatusConfig}
            isTelegram={isTelegram}
            initialVotes={selectedVotes}
            onProceedToVerify={(votes) => {
              if (!isTelegram) return;
              setSelectedVotes(votes);
              setView('verify');
            }}
          />
        )}

        {view === 'verify' && isTelegram && (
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
