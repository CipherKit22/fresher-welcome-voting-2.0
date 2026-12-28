import React, { useRef, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  History,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  EventInfoConfig,
  TelegramUserInfo,
  VoteActivityRecord,
  VotingStatusConfig,
} from '../types';
import { APP_LOGO_PATH, DEFAULT_EVENT_INFO } from '../constants';
import {
  fetchMyVoteActivity,
  loginProjectorReveal,
  ProjectorLoginResponse,
} from '../services/apiService';
import { HogwartsDivider, VintageCorners } from './HogwartsDecor';
import SortingHat3D from './SortingHat3D';

interface WelcomeScreenProps {
  telegramUser: TelegramUserInfo;
  rulesNotice: string;
  eventStartTime?: string;
  votingStatusConfig?: VotingStatusConfig;
  eventInfoConfig?: EventInfoConfig;
  isTelegram?: boolean;
  onStartVoting: () => void;
  isAdmin?: boolean;
  isCommittee?: boolean;
  isVolunteer?: boolean;
  onOpenAdmin?: () => void;
  onOpenProjector?: (data: ProjectorLoginResponse) => void;
  sessionError?: string;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  telegramUser,
  rulesNotice,
  eventStartTime,
  votingStatusConfig,
  eventInfoConfig = DEFAULT_EVENT_INFO,
  isTelegram = true,
  onStartVoting,
  isAdmin = false,
  isCommittee = false,
  isVolunteer = false,
  onOpenAdmin,
  onOpenProjector,
  sessionError,
}) => {
  const [logoHidden, setLogoHidden] = useState(false);
  const [rulesPdfOpen, setRulesPdfOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [activities, setActivities] = useState<VoteActivityRecord[]>([]);

  // Secret 10-tap logo trigger (web browser only)
  const logoTapCountRef = useRef(0);
  const lastLogoTapRef = useRef(0);
  const [projectorLoginOpen, setProjectorLoginOpen] = useState(false);
  const [projUsername, setProjUsername] = useState('');
  const [projPassword, setProjPassword] = useState('');
  const [projLoading, setProjLoading] = useState(false);
  const [projError, setProjError] = useState('');

  const handleLogoTap = () => {
    if (isTelegram || !onOpenProjector) return;
    const now = Date.now();
    const next = now - lastLogoTapRef.current <= 1500 ? logoTapCountRef.current + 1 : 1;
    lastLogoTapRef.current = now;
    if (next >= 10) {
      logoTapCountRef.current = 0;
      setProjError('');
      setProjUsername('');
      setProjPassword('');
      setProjectorLoginOpen(true);
    } else {
      logoTapCountRef.current = next;
    }
  };

  const handleProjectorLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onOpenProjector || projLoading) return;
    setProjError('');
    setProjLoading(true);
    try {
      const res = await loginProjectorReveal(projUsername.trim(), projPassword);
      setProjectorLoginOpen(false);
      onOpenProjector(res);
    } catch (err: any) {
      setProjError(err?.message || 'Invalid credentials');
    } finally {
      setProjLoading(false);
    }
  };

  const isLocked = Boolean(
    eventStartTime &&
      !Number.isNaN(new Date(eventStartTime).getTime()) &&
      new Date(eventStartTime).getTime() > Date.now()
  );

  const loadActivities = async () => {
    setActivityLoading(true);
    setActivityError('');
    try {
      const res = await fetchMyVoteActivity();
      setActivities(Array.isArray(res.activities) ? res.activities : []);
    } catch (err: any) {
      setActivityError(err?.message || 'Failed to load voting activity');
    } finally {
      setActivityLoading(false);
    }
  };

  const handleOpenActivity = () => {
    setActivityOpen(true);
    loadActivities();
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-7 sm:px-6 animate-fadeIn">
      <div className="max-w-md w-full mx-auto space-y-5 my-auto">
        {/* Regal Centered Crest Header (Logo Alone) */}
        <div className="flex flex-col items-center text-center space-y-2.5 pb-1">
          {!logoHidden && (
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onClick={handleLogoTap}
              onError={() => setLogoHidden(true)}
              className="w-20 h-24 sm:w-24 sm:h-28 object-contain animate-softFloat drop-shadow-[0_0_16px_rgba(212,175,55,0.42)] select-none"
            />
          )}
          <div className="space-y-1">
            <h1 className="font-harry text-4xl sm:text-5xl text-[#f5ebd6] leading-none drop-shadow-[0_2px_12px_rgba(212,175,55,0.38)]">
              {eventInfoConfig.appTitle}
            </h1>
            <p className="text-[15px] text-[#d8c8a8] italic font-medium">
              {eventInfoConfig.appSubtitle}
            </p>
          </div>
          <div className="pt-1">
            <span className="inline-block bg-[#121622]/95 border border-[#d4af37]/60 rounded-sm px-4 py-1 text-[10px] font-display font-bold tracking-[0.18em] uppercase text-[#e6c665]">
              {eventInfoConfig.badgeText}
            </span>
          </div>
        </div>

        {/* Dedicated 3D Sorting Hat Pedestal Showcase (Harry Potter theme only) */}
        {(!eventInfoConfig.theme || eventInfoConfig.theme === 'harry-potter') && (
          <div
            style={{ '--stagger': 1 } as React.CSSProperties}
            className="animate-staggerRise relative hp-pedestal border border-[#d4af37]/55 rounded-lg px-4 py-4 text-center overflow-hidden"
          >
            <VintageCorners color="#d4af37" />
            <p className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#d4af37]">
              The Sorting Hat · Great Hall Ceremony
            </p>
            <div className="flex justify-center my-1">
              <SortingHat3D className="w-40 h-40 sm:w-44 sm:h-44" />
            </div>
            <p className="text-xs italic text-[#d8c8a8]/90 max-w-xs mx-auto leading-snug">
              &ldquo;There&apos;s nothing hidden in your head the Sorting Hat can&apos;t see...&rdquo;
            </p>
          </div>
        )}

        {/* Account Card (Telegram) or View-Only Warning (Web Browser) */}
        {isTelegram ? (
          <div
            style={{ '--stagger': 2 } as React.CSSProperties}
            className="animate-staggerRise hp-obsidian-panel border border-[#d4af37]/55 rounded-lg px-4 py-3.5 flex items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#d4af37] shrink-0" />
                <p className="font-display font-bold text-sm text-[#f5ebd6] truncate tracking-wide">
                  {telegramUser.telegramName}
                </p>
              </div>
              <p className="text-xs text-[#c9b896] truncate font-mono">
                {telegramUser.telegramUsername
                  ? `${telegramUser.telegramUsername} · `
                  : ''}
                ID: {telegramUser.telegramUserId}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#d4af37] shrink-0" />
          </div>
        ) : (
          <div
            style={{ '--stagger': 2 } as React.CSSProperties}
            className="animate-staggerRise bg-[#2a1216]/95 border border-[#d4af37]/70 rounded-lg px-4 py-3.5 space-y-1 text-[#f5ebd6]"
          >
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#d4af37] shrink-0" />
              <p className="font-display font-bold text-xs uppercase tracking-wider text-[#e6c665]">
                View-Only Mode · Telegram Required to Vote
              </p>
            </div>
            <p className="text-xs text-[#e6d5c1] leading-relaxed">
              Web Browser မှ King &amp; Queen များကိုသာ ကြည့်ရှုနိုင်ပါသည်။ မဲပေးရန် ဤ Voting App ကို Telegram Bot မှတစ်ဆင့် ဖွင့်လှစ်ပါ။
            </p>
          </div>
        )}

        {sessionError && (
          <div className="px-4 py-3 rounded-lg bg-[#2b2110] border border-[#d4af37]/65 text-xs text-[#f5ebd6]">
            Telegram verification note: {sessionError}
          </div>
        )}

        {/* Current Voting Round / Lock Status Decree */}
        {(isLocked || Boolean(votingStatusConfig?.unlockLabel?.trim())) && (
          <div
            className={`px-4 py-3 rounded-lg border flex items-center gap-2.5 text-xs font-semibold ${
              isLocked
                ? 'bg-[#2a1216] border-[#d4af37]/65 text-[#f7d8d8]'
                : 'bg-[#132a1e] border-[#d4af37]/65 text-[#d7eedc]'
            }`}
          >
            {isLocked && (
              <Lock className="w-4 h-4 shrink-0 text-[#f0a5a5]" />
            )}
            <span className="leading-snug font-display tracking-wide">
              {isLocked
                ? votingStatusConfig?.lockReason?.trim()
                  ? `Voting Locked · ${votingStatusConfig.lockReason.trim()}`
                  : 'Voting is currently locked'
                : `Voting Open · ${votingStatusConfig?.unlockLabel?.trim()}`}
            </span>
          </div>
        )}

        {/* Aged Parchment Decree: Voting Rules, Steps & Gryffindor Wax-Seal CTA */}
        <div
          style={{ '--stagger': 3 } as React.CSSProperties}
          className="animate-staggerRise relative hp-parchment border border-[#8c6723] rounded-lg p-5 sm:p-6 space-y-4"
        >
          <VintageCorners />
          <div className="space-y-1.5 relative z-10">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-[#2a1d12] uppercase tracking-wider">
              <Info className="w-4 h-4 text-[#740001] shrink-0" />
              <span>Voting Decree · စည်းမျဉ်းစည်းကမ်းများ</span>
            </div>
            <p className="text-[14px] text-[#3d2c1e] leading-relaxed whitespace-pre-line">
              {rulesNotice}
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setRulesPdfOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#efe1c2] hover:bg-[#e7d4ab] border border-[#8c6723]/70 text-[12px] font-bold text-[#5a1a12] transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#740001]" />
                <span>စည်းမျဉ်းစည်းကမ်း PDF ကြည့်ရှုရန်</span>
              </button>
            </div>
          </div>

          <HogwartsDivider />

          {/* Classic 3-Step Strip (Hogwarts Houses) */}
          <div className="grid grid-cols-3 gap-2 pt-0.5 relative z-10">
            <div className="rounded-md bg-[#e4e9f2] border border-[#222f5b]/45 px-2.5 py-2 text-center">
              <span className="block font-display text-[10px] font-bold uppercase tracking-wider text-[#222f5b] tabular-nums">
                I. Select
              </span>
              <span className="block text-xs font-semibold text-[#1d2233] mt-0.5 leading-tight">
                King & Queen
              </span>
            </div>
            <div className="rounded-md bg-[#f3e1dc] border border-[#740001]/45 px-2.5 py-2 text-center">
              <span className="block font-display text-[10px] font-bold uppercase tracking-wider text-[#740001] tabular-nums">
                II. Verify
              </span>
              <span className="block text-xs font-semibold text-[#2a1d12] mt-0.5 leading-tight">
                Roll & Code
              </span>
            </div>
            <div className="rounded-md bg-[#e2ece4] border border-[#1a472a]/45 px-2.5 py-2 text-center">
              <span className="block font-display text-[10px] font-bold uppercase tracking-wider text-[#1a472a] tabular-nums">
                III. Cast
              </span>
              <span className="block text-xs font-semibold text-[#192b20] mt-0.5 leading-tight">
                Confirm Name
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartVoting}
            className="hp-btn-shimmer relative z-10 w-full min-h-[48px] rounded-md hp-wax-seal hover:brightness-110 border border-[#d4af37] text-[#f7e7c4] font-display font-bold text-xs sm:text-sm tracking-wider uppercase px-5 py-3 flex items-center justify-center gap-2 transition-all animate-lumos cursor-pointer"
          >
            <span>
              {isTelegram
                ? 'King & Queen များကြည့်ရှုရွေးချယ်မည်'
                : 'View King & Queen Candidates'}
            </span>
            <ChevronRight className="w-4 h-4 text-[#d4af37]" />
          </button>
        </div>

        {/* User Voting Activity Log Button (Telegram Only) */}
        {isTelegram && (
          <button
            type="button"
            onClick={handleOpenActivity}
            style={{ '--stagger': 4 } as React.CSSProperties}
            className="animate-staggerRise w-full text-left hp-obsidian-panel hover:border-[#d4af37] border border-[#d4af37]/50 rounded-lg px-4 py-3.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#f5ebd6] border border-[#8c6723] flex items-center justify-center text-[#740001] shrink-0">
                <History className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-[#f5ebd6] tracking-wide">
                  My Voting Activity · မဲပေးမှုမှတ်တမ်း
                </p>
                <p className="text-xs text-[#c9b896] truncate">
                  မိမိမဲပေးခဲ့သမျှ မှတ်တမ်းများကို ပြန်လည်ကြည့်ရှုရန်
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#d4af37] shrink-0" />
          </button>
        )}

        {/* Slytherin Emerald Card: Admin Access Only */}
        {isAdmin && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            style={{ '--stagger': 4 } as React.CSSProperties}
            className="animate-staggerRise w-full text-left bg-[#163022]/95 hover:bg-[#1e402d] border border-[#d4af37]/65 rounded-lg px-4 py-3.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div>
              <p className="font-display font-bold text-sm text-[#f5ebd6] tracking-wide">
                {isVolunteer
                  ? 'Open Volunteer Console'
                  : isCommittee
                  ? 'View Voting Results'
                  : 'Open Admin Console'}
              </p>
              <p className="text-xs text-[#c4dacb]">
                {isVolunteer
                  ? 'Major passcodes & student voting status (view only)'
                  : isCommittee
                  ? 'Live King & Queen vote standings (view only)'
                  : 'Live vote standings, student list & settings'}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#d4af37] shrink-0" />
          </button>
        )}
      </div>

      {/* Subtle Low-Contrast Footer */}
      <footer className="max-w-md w-full mx-auto pt-6 pb-1 text-center space-y-1">
        <p className="font-display text-[11px] text-[#c9b896]/80 tracking-wider uppercase">
          {eventInfoConfig.footerText}
        </p>
        <p className="text-[10px] text-[#c9b896]/45 font-normal">
          CEIT 4th year Tay Zar Min Htay
        </p>
      </footer>

      {/* Secret Projector Reveal Login Modal (Web Browser Only) */}
      {projectorLoginOpen && !isTelegram && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <form
            onSubmit={handleProjectorLoginSubmit}
            className="hp-parchment border border-[#8c6723] rounded-lg max-w-sm w-full p-6 space-y-4 shadow-2xl animate-modalReveal text-[#2a1d12]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#8c6723]/35 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#740001]" />
                <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#2a1d12]">
                  Projector Access
                </h3>
              </div>
              <button
                type="button"
                disabled={projLoading}
                onClick={() => setProjectorLoginOpen(false)}
                className="p-1 text-[#59422f] hover:text-[#2a1d12] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#463526] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={projUsername}
                  onChange={(e) => setProjUsername(e.target.value)}
                  className="w-full min-h-[42px] bg-[#faf4e6] border border-[#8c6723]/75 rounded-md px-3.5 py-2 text-sm text-[#2a1d12] focus:outline-none focus:border-[#740001]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#463526] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="off"
                  value={projPassword}
                  onChange={(e) => setProjPassword(e.target.value)}
                  className="w-full min-h-[42px] bg-[#faf4e6] border border-[#8c6723]/75 rounded-md px-3.5 py-2 text-sm text-[#2a1d12] focus:outline-none focus:border-[#740001]"
                />
              </div>
            </div>

            {projError && (
              <div className="p-2.5 rounded-md bg-[#f4d8d8] border border-[#740001]/60 text-xs font-semibold text-[#660b0b]">
                {projError}
              </div>
            )}

            <button
              type="submit"
              disabled={projLoading}
              className="hp-btn-shimmer w-full min-h-[44px] rounded-md hp-wax-seal border border-[#d4af37] text-[#f7e7c4] font-display text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {projLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{projLoading ? 'Verifying...' : 'Enter Projector Mode'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Official Rules PDF Modal */}
      {rulesPdfOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
          <div className="hp-parchment border border-[#8c6723] rounded-lg max-w-3xl w-full h-[88vh] flex flex-col shadow-2xl animate-modalReveal overflow-hidden">
            <div className="px-4 py-3 border-b border-[#8c6723]/50 flex items-center justify-between gap-2 bg-[#740001] text-[#f5ebd6]">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#d4af37] shrink-0" />
                <h3 className="font-display font-bold text-xs sm:text-sm uppercase tracking-wider truncate">
                  Official Rules · စည်းမျဉ်းစည်းကမ်းများ (PDF)
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href="/rules.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 border border-[#d4af37]/50 text-[11px] font-semibold text-[#f5ebd6] inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3 text-[#d4af37]" />
                  <span>Open / Save</span>
                </a>
                <button
                  type="button"
                  onClick={() => setRulesPdfOpen(false)}
                  className="p-1.5 rounded-md hover:bg-white/15 text-[#f5ebd6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#2a241d] overflow-y-auto p-3 sm:p-4 space-y-3">
              {[1, 2, 3, 4, 5, 6, 7].map((pageNum) => (
                <div
                  key={pageNum}
                  className="bg-white rounded-md shadow-lg overflow-hidden border border-[#8c6723]/40"
                >
                  <img
                    src={`/rules-pages/page-${pageNum}.webp`}
                    alt={`Voting Rules Page ${pageNum}`}
                    loading={pageNum === 1 ? 'eager' : 'lazy'}
                    className="w-full h-auto block"
                  />
                  <div className="bg-[#f1e3c4] border-t border-[#8c6723]/30 py-1 text-center font-mono text-[10px] font-semibold text-[#5a432e]">
                    Page {pageNum} / 7
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* My Voting Activity Modal */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="hp-parchment border border-[#8c6723] rounded-lg max-w-md w-full max-h-[82vh] flex flex-col shadow-2xl animate-modalReveal overflow-hidden">
            <div className="px-5 py-4 border-b border-[#8c6723]/50 flex items-center justify-between gap-3 bg-[#740001] text-[#f5ebd6]">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#d4af37]" />
                <h3 className="font-display font-bold text-sm text-[#f5ebd6] uppercase tracking-wider">
                  My Voting Activity
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={loadActivities}
                  disabled={activityLoading}
                  className="p-1.5 rounded-md hover:bg-white/15 text-[#f5ebd6] cursor-pointer disabled:opacity-50"
                  title="Refresh"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${activityLoading ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setActivityOpen(false)}
                  className="p-1.5 rounded-md hover:bg-white/15 text-[#f5ebd6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1 text-[#2a1d12]">
              {activityLoading ? (
                <div className="py-10 flex flex-col items-center justify-center text-xs text-[#4a4f4d] gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-[#1f2421]" />
                  <span>Loading your voting activity...</span>
                </div>
              ) : activityError ? (
                <div className="p-4 rounded-2xl bg-[#fdebec] border border-[#9e3b42]/40 text-xs text-[#6e1f26]">
                  {activityError}
                </div>
              ) : activities.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#1f2421]">
                    No voting activity yet
                  </p>
                  <p className="text-xs text-[#5e5a58]">
                    သင်မဲပေးပြီးသည့်အခါ ဤနေရာတွင် မှတ်တမ်းအဖြစ် ပေါ်လာပါမည်။
                  </p>
                </div>
              ) : (
                activities.map((act) => (
                  <div
                    key={act.id}
                    className="bg-[#dff0f8]/55 border-[1.5px] border-dashed border-[#343a38]/55 rounded-[18px] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#dae4b8] border border-[#2f3533]/40 text-[11px] font-bold text-[#1f2421]">
                        {act.roundLabel || 'General Voting'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4f4d] tabular-nums">
                        <Clock className="w-3 h-3" />
                        {new Date(act.votedAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="space-y-1 pt-1 border-t border-dashed border-[#343a38]/25">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#4a4f4d] inline-flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5 text-[#1f2421]" />
                          King
                        </span>
                        <span className="font-bold text-[#1f2421] text-right">
                          {act.kingName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#4a4f4d] inline-flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5 text-[#1f2421]" />
                          Queen
                        </span>
                        <span className="font-bold text-[#1f2421] text-right">
                          {act.queenName}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-dashed border-[#343a38]/25 text-[11px] text-[#4a4f4d]">
                      Voter: <span className="font-semibold text-[#1f2421]">{act.studentName}</span> · {act.studentYear} · {act.studentMajor} · Roll {act.studentRollNumber}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WelcomeScreen;
