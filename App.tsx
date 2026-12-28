import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen';
import Ballot from './components/Ballot';
import IdentityWizard from './components/IdentityWizard';
import VoteReceipt from './components/VoteReceipt';
import AdminDashboard from './components/AdminDashboard';
import WinnerReveal from './components/WinnerReveal';
import ProjectorReveal from './components/ProjectorReveal';
import { HogwartsDivider, MagicalBackdrop } from './components/HogwartsDecor';
import BackgroundMusic from './components/BackgroundMusic';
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
  ProjectorLoginResponse,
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
  const [projectorData, setProjectorData] = useState<ProjectorLoginResponse | null>(null);

  const loadBootstrap = async () => {
    try {
      const data = await fetchPublicBootstrap();
      if (!data || !Array.isArray(data.candidates)) return;

      const safeWinnerConfig: WinnerConfig = {
        isAnnounced: Boolean(data.winnerConfig?.isAnnounced),
        kingId: data.winnerConfig?.kingId ?? null,
        queenId: data.winnerConfig?.queenId ?? null,
        princeId: data.winnerConfig?.princeId ?? null,
        princessId: data.winnerConfig?.princessId ?? null,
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
    const minDurationMs = 3400;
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

      if (initialReady && elapsed >= minDurationMs + 850) {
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

  const activeTheme = eventInfoConfig.theme || 'harry-potter';
  const isHarryPotter = activeTheme === 'harry-potter';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = activeTheme;
    }
  }, [activeTheme]);

  const isAdmin = Boolean(adminSession);
  const isCommittee = adminSession?.role === AdminRole.Committee;
  const isVolunteer = adminSession?.role === AdminRole.Volunteer;
  const isTelegram =
    getTelegramContext().isInsideTelegram || Boolean(telegramUser.isTelegramWebApp);

  const renderContent = () => {
    if (projectorData && !isTelegram) {
      return (
        <ProjectorReveal
          candidates={Array.isArray(projectorData.candidates) ? projectorData.candidates : []}
          kingId={projectorData.winnerConfig?.kingId ?? null}
          queenId={projectorData.winnerConfig?.queenId ?? null}
          princeId={projectorData.winnerConfig?.princeId ?? null}
          princessId={projectorData.winnerConfig?.princessId ?? null}
          eventInfoConfig={projectorData.eventInfoConfig || eventInfoConfig}
          totalVotes={typeof projectorData.totalVotes === 'number' ? projectorData.totalVotes : undefined}
          onExit={() => setProjectorData(null)}
        />
      );
    }

    if (loading) {
      return (
        <div className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center overflow-hidden">
          <MagicalBackdrop />
        <div className="relative z-10 flex flex-col items-center max-w-sm w-full animate-fadeIn">
          {/* Illuminated Crest */}
          <div className="relative flex items-center justify-center mb-4">
            <div className="absolute w-32 h-32 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.28)_0%,transparent_70%)] blur-md" />
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={(e) => e.currentTarget.classList.add('hidden')}
              className="relative w-20 h-24 object-contain animate-softFloat drop-shadow-[0_0_16px_rgba(212,175,55,0.5)]"
            />
          </div>

          <p className="font-harry text-4xl sm:text-5xl text-[#f5ebd6] leading-none drop-shadow-[0_2px_14px_rgba(212,175,55,0.42)]">
            {eventInfoConfig.appTitle}
          </p>

          <div className="w-full max-w-[240px] my-2.5">
            <HogwartsDivider dark />
          </div>

          {/* Quote (Marauder's Map only in Harry Potter theme) */}
          <p
            key={loadProgress < 100 ? 'swear' : 'managed'}
            className="animate-inkReveal text-sm sm:text-base italic text-[#e4d3ab] min-h-[28px] tracking-wide"
          >
            {isHarryPotter
              ? loadProgress < 100
                ? '“I solemnly swear that I am up to no good...”'
                : '“Mischief managed.”'
              : loadProgress < 100
              ? eventInfoConfig.appSubtitle
              : 'Welcome! Ready to vote.'}
          </p>

          {/* Progress Bar (with Flying Golden Snitch only in Harry Potter theme) */}
          <div className="relative w-full max-w-[280px] mt-8 pt-2">
            <div className="relative h-2 bg-[#141926] rounded-sm border border-[#d4af37]/65 shadow-[inset_0_1px_4px_rgba(0,0,0,0.7)]">
              <div
                className="h-full bg-gradient-to-r from-[#740001] via-[#d4af37] to-[#f7e28b] rounded-xs transition-[width] duration-150 ease-out shadow-[0_0_12px_rgba(212,175,55,0.65)]"
                style={{ width: `${loadProgress}%` }}
              />

              {isHarryPotter && (
              <div
                className="absolute top-1/2 z-20 pointer-events-none transition-[left] duration-150 ease-out animate-snitch-hover"
                style={{ left: `${loadProgress}%` }}
              >
                <div className="flex items-center justify-center drop-shadow-[0_0_10px_rgba(247,226,139,0.85)]">
                  {/* Left Wing */}
                  <svg
                    viewBox="0 0 36 16"
                    className="w-8 h-4 -mr-1.5 animate-snitch-wing-l"
                    fill="none"
                  >
                    <path
                      d="M35 9C27 2 14 0 2 3C8 6 15 8 22 9C16 10 10 11 5 12C15 13 27 12 35 9Z"
                      fill="url(#snitchWingL)"
                      stroke="#f5e6a8"
                      strokeWidth="0.6"
                    />
                    <defs>
                      <linearGradient id="snitchWingL" x1="2" y1="6" x2="35" y2="9" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#fff8d6" stopOpacity="0.95" />
                        <stop offset="1" stopColor="#d4af37" stopOpacity="0.7" />
                      </linearGradient>
                    </defs>
                  </svg>

                  {/* Golden Orb Body */}
                  <span className="relative w-4 h-4 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff6c2_0%,#e8c24e_48%,#9c7218_100%)] border border-[#fff2b2]/80 shadow-[0_0_12px_rgba(212,175,55,0.9)] shrink-0" />

                  {/* Right Wing */}
                  <svg
                    viewBox="0 0 36 16"
                    className="w-8 h-4 -ml-1.5 animate-snitch-wing-r"
                    fill="none"
                  >
                    <path
                      d="M1 9C9 2 22 0 34 3C28 6 21 8 14 9C20 10 26 11 31 12C21 13 9 12 1 9Z"
                      fill="url(#snitchWingR)"
                      stroke="#f5e6a8"
                      strokeWidth="0.6"
                    />
                    <defs>
                      <linearGradient id="snitchWingR" x1="34" y1="6" x2="1" y2="9" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#fff8d6" stopOpacity="0.95" />
                        <stop offset="1" stopColor="#d4af37" stopOpacity="0.7" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>
              )}
            </div>
          </div>

          <span className="mt-4 font-mono text-[11px] font-semibold text-[#d4af37] tracking-widest tabular-nums">
            {loadProgress}%
          </span>
        </div>
      </div>
    );
  }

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
            princeId={winnerConfig?.princeId ?? null}
            princessId={winnerConfig?.princessId ?? null}
            eventInfoConfig={eventInfoConfig}
            isAdmin={isAdmin}
            isCommittee={isCommittee}
            isVolunteer={isVolunteer}
            onOpenAdmin={() => setView('admin-dashboard')}
            onOpenProjector={(data) => setProjectorData(data)}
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
            onOpenProjector={(data) => setProjectorData(data)}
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

  return (
    <>
      <BackgroundMusic enabled={isHarryPotter} />
      {renderContent()}
    </>
  );
};

export default App;
