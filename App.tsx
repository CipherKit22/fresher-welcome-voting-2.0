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
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#343a38]/30" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#e89bb7] border-r-[#9ecae1] animate-orbit" />
            <div className="absolute inset-2.5 rounded-full border-2 border-transparent border-b-[#c2d18e] border-l-[#f4bfd3] animate-orbitReverse" />
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-14 h-16 object-contain animate-softFloat"
            />
          </div>
          <p className="text-sm font-bold text-[#1f2421] tracking-tight">
            {eventInfoConfig.appTitle}
          </p>
          <p className="text-xs font-medium text-[#5c5a57] mt-1">
            Preparing King & Queen Ballot...
          </p>
          <div className="w-44 h-2 bg-white rounded-full overflow-hidden mt-4 border border-[#2f3533]/40">
            <div className="h-full w-1/2 bg-gradient-to-r from-[#fbdce6] via-[#dff0f8] to-[#dae4b8] rounded-full skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = Boolean(adminSession);
  const isCommittee = adminSession?.role === AdminRole.Committee;
  const isVolunteer = adminSession?.role === AdminRole.Volunteer;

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
        eventInfoConfig={eventInfoConfig}
        isAdmin={isAdmin}
        isCommittee={isCommittee}
        isVolunteer={isVolunteer}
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
        eventStartTime={eventStartTime}
        votingStatusConfig={votingStatusConfig}
        eventInfoConfig={eventInfoConfig}
        onStartVoting={() => setView('ballot')}
        isAdmin={isAdmin}
        isCommittee={isCommittee}
        isVolunteer={isVolunteer}
        onOpenAdmin={() => setView('admin-dashboard')}
        sessionError={sessionError}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Pastel Top Bar */}
      <header className="bg-[#fffefe]/92 backdrop-blur-md border-b-[1.5px] border-dashed border-[#343a38]/40 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (view === 'verify') setView('ballot');
              else setView('welcome');
            }}
            className="min-h-[38px] px-3 rounded-full border border-[#2f3533]/35 bg-[#fdf3f7] hover:bg-[#fbdce6] inline-flex items-center gap-1.5 text-xs font-semibold text-[#1f2421] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{view === 'verify' ? 'Candidates' : 'Home'}</span>
          </button>

          <div className="flex items-center justify-end sm:justify-center gap-2 min-w-0 flex-1">
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="w-7 h-8 object-contain shrink-0"
            />
            <span className="font-bold text-[13px] sm:text-sm text-[#1f2421] truncate">
              {eventInfoConfig.appTitle}
            </span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setView('admin-dashboard')}
              className="min-h-[36px] px-3 rounded-full bg-[#dae4b8] border border-[#2f3533] text-xs font-semibold text-[#1f2421] hover:bg-[#cedb9f] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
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
