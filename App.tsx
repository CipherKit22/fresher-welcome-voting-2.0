import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen';
import Ballot from './components/Ballot';
import IdentityWizard from './components/IdentityWizard';
import VoteReceipt from './components/VoteReceipt';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import WinnerReveal from './components/WinnerReveal';
import {
  AdminRole,
  Candidate,
  TelegramUserInfo,
  Votes,
  WinnerConfig,
} from './types';
import { APP_LOGO_PATH, DEFAULT_BOT_CONFIG } from './constants';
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
  | 'admin-login'
  | 'admin-dashboard';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('welcome');
  const [loading, setLoading] = useState(true);

  const [candidates, setCandidates] = useState<Candidate[]>([]);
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

  const [adminSession, setAdminSession] = useState<{
    token: string;
    role: AdminRole;
    username: string;
  } | null>(null);

  const loadBootstrap = async () => {
    try {
      const data = await fetchPublicBootstrap();
      setCandidates(data.candidates);
      setEventStartTime(data.eventStartTime);
      setWinnerConfig(data.winnerConfig);
      if (data.rulesNotice) setRulesNotice(data.rulesNotice);

      if (data.winnerConfig.isAnnounced) {
        setView((prev) =>
          prev === 'admin-login' || prev === 'admin-dashboard' ? prev : 'winner-reveal'
        );
      } else {
        setView((prev) => (prev === 'winner-reveal' ? 'welcome' : prev));
      }
    } catch {
      // Keep current state on transient network errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBootstrap();
    initTelegramSession()
      .then((res) => {
        if (res.telegramUser) {
          setTelegramUser(res.telegramUser);
        }
      })
      .catch(() => {});

    const interval = setInterval(loadBootstrap, 8000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-sky-800">
        Loading TU Hmawbi Voting App...
      </div>
    );
  }

  if (view === 'admin-dashboard' && adminSession) {
    return (
      <AdminDashboard
        adminToken={adminSession.token}
        adminRole={adminSession.role}
        adminUsername={adminSession.username}
        onLogout={() => {
          setAdminSession(null);
          setView(winnerConfig.isAnnounced ? 'winner-reveal' : 'welcome');
        }}
      />
    );
  }

  if (view === 'admin-login') {
    return (
      <AdminLogin
        onLoginSuccess={(session) => {
          setAdminSession(session);
          setView('admin-dashboard');
        }}
        onBack={() =>
          setView(winnerConfig.isAnnounced ? 'winner-reveal' : 'welcome')
        }
      />
    );
  }

  if (view === 'winner-reveal') {
    return (
      <WinnerReveal
        candidates={candidates}
        kingId={winnerConfig.kingId}
        queenId={winnerConfig.queenId}
        onAdminLogin={() => setView('admin-login')}
      />
    );
  }

  if (view === 'welcome') {
    return (
      <WelcomeScreen
        telegramUser={telegramUser}
        rulesNotice={rulesNotice}
        onStartVoting={() => setView('ballot')}
        onAdminClick={() => setView('admin-login')}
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

          <div className="flex items-center gap-2 min-w-0">
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover border border-sky-200 shrink-0"
            />
            <span className="font-bold text-sm text-slate-900 truncate">
              TU Hmawbi · King & Queen
            </span>
          </div>

          <span className="text-xs text-sky-700 truncate max-w-[110px] shrink-0">
            {telegramUser.telegramUsername || telegramUser.telegramName}
          </span>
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
