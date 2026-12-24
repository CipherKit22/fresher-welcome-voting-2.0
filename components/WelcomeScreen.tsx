import React, { useState } from 'react';
import {
  ChevronRight,
  Clock,
  Crown,
  History,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EventInfoConfig,
  TelegramUserInfo,
  VoteActivityRecord,
  VotingStatusConfig,
} from '../types';
import { APP_LOGO_PATH, DEFAULT_EVENT_INFO } from '../constants';
import { fetchMyVoteActivity } from '../services/apiService';
import { HogwartsDivider, VintageCorners } from './HogwartsDecor';
import SortingHat3D from './SortingHat3D';

interface WelcomeScreenProps {
  telegramUser: TelegramUserInfo;
  rulesNotice: string;
  eventStartTime?: string;
  votingStatusConfig?: VotingStatusConfig;
  eventInfoConfig?: EventInfoConfig;
  onStartVoting: () => void;
  isAdmin?: boolean;
  isCommittee?: boolean;
  isVolunteer?: boolean;
  onOpenAdmin?: () => void;
  sessionError?: string;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  telegramUser,
  rulesNotice,
  eventStartTime,
  votingStatusConfig,
  eventInfoConfig = DEFAULT_EVENT_INFO,
  onStartVoting,
  isAdmin = false,
  isCommittee = false,
  isVolunteer = false,
  onOpenAdmin,
  sessionError,
}) => {
  const [logoHidden, setLogoHidden] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [activities, setActivities] = useState<VoteActivityRecord[]>([]);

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
      <div className="max-w-md w-full mx-auto space-y-4 my-auto">
        {/* Hogwarts Centerpiece Header with 3D Sorting Hat */}
        <div className="flex flex-col items-center text-center space-y-2 pb-1">
          <div className="flex items-center justify-center gap-3">
            {!logoHidden && (
              <img
                src={APP_LOGO_PATH}
                alt="TU Hmawbi Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoHidden(true)}
                className="w-16 h-20 sm:w-20 sm:h-24 object-contain animate-softFloat drop-shadow-[0_0_12px_rgba(212,175,55,0.4)]"
              />
            )}
            <SortingHat3D className="w-28 h-28 sm:w-32 sm:h-32" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-[26px] font-bold text-[#f5ebd6] leading-tight tracking-wide drop-shadow-[0_2px_8px_rgba(212,175,55,0.25)]">
              {eventInfoConfig.appTitle}
            </h1>
            <p className="text-sm text-[#d8c8a8] font-medium">
              {eventInfoConfig.appSubtitle}
            </p>
          </div>
          <div className="pt-1">
            <span className="inline-block bg-[#161c2c]/95 border border-[#d4af37]/60 rounded-full px-3.5 py-1 text-[10px] font-bold tracking-[0.13em] uppercase text-[#e6c665] shadow-2xs">
              {eventInfoConfig.badgeText}
            </span>
          </div>
        </div>

        {/* Ravenclaw Midnight Card: Voter Account */}
        <div
          style={{ '--stagger': 1 } as React.CSSProperties}
          className="animate-staggerRise bg-[#162033]/95 border-[1.5px] border-dashed border-[#d4af37]/60 rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#d4af37] shrink-0" />
              <p className="font-bold text-sm text-[#f5ebd6] truncate">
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

        {sessionError && (
          <div className="px-4 py-3 rounded-[18px] bg-[#2b2110] border-[1.5px] border-dashed border-[#d4af37]/70 text-xs text-[#f5ebd6]">
            Telegram verification note: {sessionError}
          </div>
        )}

        {/* Current Voting Round / Lock Status Pill */}
        {(isLocked || Boolean(votingStatusConfig?.unlockLabel?.trim())) && (
          <div
            className={`px-4 py-3 rounded-[18px] border-[1.5px] border-dashed flex items-center gap-2.5 text-xs font-semibold ${
              isLocked
                ? 'bg-[#2a1216] border-[#d4af37]/65 text-[#f7d8d8]'
                : 'bg-[#132a1e] border-[#d4af37]/65 text-[#d7eedc]'
            }`}
          >
            {isLocked ? (
              <Lock className="w-4 h-4 shrink-0 text-[#f0a5a5]" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0 text-[#d4af37]" />
            )}
            <span className="leading-snug">
              {isLocked
                ? votingStatusConfig?.lockReason?.trim()
                  ? `Voting Locked · ${votingStatusConfig.lockReason.trim()}`
                  : 'Voting is currently locked'
                : `Voting Open · ${votingStatusConfig?.unlockLabel?.trim()}`}
            </span>
          </div>
        )}

        {/* Aged Parchment Scroll Card: Voting Rules, Steps & Gryffindor Action Button */}
        <div
          style={{ '--stagger': 2 } as React.CSSProperties}
          className="animate-staggerRise relative hp-parchment border-[1.5px] border-dashed border-[#8c6723]/85 rounded-[22px] p-5 sm:p-6 space-y-4"
        >
          <VintageCorners />
          <div className="space-y-1.5 relative z-10">
            <div className="flex items-center gap-2 text-sm font-bold text-[#2a1d12]">
              <Info className="w-4 h-4 text-[#740001] shrink-0" />
              <span>Voting Rules · စည်းမျဉ်းစည်းကမ်းများ</span>
            </div>
            <p className="text-xs sm:text-[13px] text-[#463526] leading-relaxed whitespace-pre-line">
              {rulesNotice}
            </p>
          </div>

          <HogwartsDivider />

          {/* Compact 3-Step Strip (Hogwarts Houses) */}
          <div className="grid grid-cols-3 gap-2 pt-0.5 relative z-10">
            <div className="rounded-2xl bg-[#e4e9f2] border border-[#222f5b]/30 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222f5b] tabular-nums">
                01 Select
              </span>
              <span className="block text-[11px] font-semibold text-[#1d2233] mt-0.5 leading-tight">
                King & Queen
              </span>
            </div>
            <div className="rounded-2xl bg-[#f3e1dc] border border-[#740001]/30 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#740001] tabular-nums">
                02 Verify
              </span>
              <span className="block text-[11px] font-semibold text-[#2a1d12] mt-0.5 leading-tight">
                Roll & Code
              </span>
            </div>
            <div className="rounded-2xl bg-[#e2ece4] border border-[#1a472a]/30 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#1a472a] tabular-nums">
                03 Vote
              </span>
              <span className="block text-[11px] font-semibold text-[#192b20] mt-0.5 leading-tight">
                Confirm Name
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartVoting}
            className="relative z-10 w-full min-h-[48px] rounded-full hp-wax-seal hover:brightness-110 active:scale-[0.985] border border-[#d4af37] text-[#f7e7c4] font-bold text-sm px-5 py-3 flex items-center justify-center gap-2 transition-all animate-lumos cursor-pointer"
          >
            <span>King & Queen များကြည့်ရှုရွေးချယ်မည်</span>
            <ChevronRight className="w-4 h-4 text-[#d4af37]" />
          </button>
        </div>

        {/* User Voting Activity Log Button */}
        <button
          type="button"
          onClick={handleOpenActivity}
          style={{ '--stagger': 3 } as React.CSSProperties}
          className="animate-staggerRise w-full text-left bg-[#181e2d]/95 hover:bg-[#20273b] border-[1.5px] border-dashed border-[#d4af37]/55 rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#f5ebd6] border border-[#b58938] flex items-center justify-center text-[#740001] shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#f5ebd6]">
                My Voting Activity · မဲပေးမှုမှတ်တမ်း
              </p>
              <p className="text-xs text-[#c9b896] truncate">
                မိမိမဲပေးခဲ့သမျှ မှတ်တမ်းများကို ပြန်လည်ကြည့်ရှုရန်
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#d4af37] shrink-0" />
        </button>

        {/* Slytherin Emerald Card: Admin Access Only */}
        {isAdmin && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            style={{ '--stagger': 3 } as React.CSSProperties}
            className="animate-staggerRise w-full text-left bg-[#163022]/95 hover:bg-[#1e402d] border-[1.5px] border-dashed border-[#d4af37]/65 rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div>
              <p className="font-bold text-sm text-[#f5ebd6]">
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
        <p className="text-[11px] text-[#c9b896]/80">
          {eventInfoConfig.footerText}
        </p>
        <p className="text-[10px] text-[#c9b896]/45 font-normal">
          CEIT 4th year Tay Zar Min Htay
        </p>
      </footer>

      {/* My Voting Activity Modal */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#f5ebd6] border-[1.5px] border-dashed border-[#8c6723] rounded-[26px] max-w-md w-full max-h-[82vh] flex flex-col shadow-2xl animate-fadeIn overflow-hidden">
            <div className="px-5 py-4 border-b border-dashed border-[#8c6723]/40 flex items-center justify-between gap-3 bg-[#740001] text-[#f5ebd6]">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#d4af37]" />
                <h3 className="font-display font-bold text-sm text-[#f5ebd6]">
                  My Voting Activity
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={loadActivities}
                  disabled={activityLoading}
                  className="p-1.5 rounded-full hover:bg-white/15 text-[#f5ebd6] cursor-pointer disabled:opacity-50"
                  title="Refresh"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${activityLoading ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setActivityOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/15 text-[#f5ebd6] cursor-pointer"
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
