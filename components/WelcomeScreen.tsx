import React, { useState } from 'react';
import { ChevronRight, Info, ShieldCheck } from 'lucide-react';
import { TelegramUserInfo } from '../types';
import { APP_LOGO_PATH } from '../constants';

interface WelcomeScreenProps {
  telegramUser: TelegramUserInfo;
  rulesNotice: string;
  onStartVoting: () => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  sessionError?: string;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  telegramUser,
  rulesNotice,
  onStartVoting,
  isAdmin = false,
  onOpenAdmin,
  sessionError,
}) => {
  const [logoHidden, setLogoHidden] = useState(false);

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-7 sm:px-6 animate-fadeIn">
      <div className="max-w-md w-full mx-auto space-y-4 my-auto">
        {/* Cute Centered Header */}
        <div className="flex flex-col items-center text-center space-y-2 pb-1">
          {!logoHidden && (
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoHidden(true)}
              className="w-20 h-24 sm:w-24 sm:h-28 object-contain animate-softFloat"
            />
          )}
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-bold text-[#1f2421] leading-tight tracking-tight">
              TU Hmawbi · King & Queen
            </h1>
            <p className="text-sm text-[#4a4f4d] font-medium">
              Fresher Welcome Ceremony Voting
            </p>
          </div>
          <div className="pt-1">
            <span className="inline-block bg-white/95 border border-[#343a38]/20 rounded-full px-3.5 py-1 text-[10px] font-bold tracking-[0.13em] uppercase text-[#565b59] shadow-2xs">
              Engineering Students Only · One Vote Each
            </span>
          </div>
        </div>

        {/* Baby Blue Dashed Card: Voter Account */}
        <div
          style={{ '--stagger': 1 } as React.CSSProperties}
          className="animate-staggerRise bg-[#dff0f8] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#1f2421] shrink-0" />
              <p className="font-bold text-sm text-[#1f2421] truncate">
                {telegramUser.telegramName}
              </p>
            </div>
            <p className="text-xs text-[#3b4240] truncate font-mono">
              {telegramUser.telegramUsername
                ? `${telegramUser.telegramUsername} · `
                : ''}
              ID: {telegramUser.telegramUserId}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#2f3533] shrink-0" />
        </div>

        {sessionError && (
          <div className="px-4 py-3 rounded-[18px] bg-[#fff4d6] border-[1.5px] border-dashed border-[#8a6d1b]/60 text-xs text-[#4a3b0c]">
            Telegram verification note: {sessionError}
          </div>
        )}

        {/* White Dashed Card: Voting Rules, Steps & Blush Pink Action Button */}
        <div
          style={{ '--stagger': 2 } as React.CSSProperties}
          className="animate-staggerRise bg-[#fffefe] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[22px] p-5 space-y-4 shadow-[0_8px_24px_rgba(45,40,42,0.04)]"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1f2421]">
              <Info className="w-4 h-4 text-[#1f2421] shrink-0" />
              <span>Voting Rules · စည်းမျဉ်းစည်းကမ်းများ</span>
            </div>
            <p className="text-xs sm:text-[13px] text-[#454b49] leading-relaxed whitespace-pre-line">
              {rulesNotice}
            </p>
          </div>

          {/* Compact 3-Step Strip */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-2xl bg-[#fdf3f7] border border-[#343a38]/20 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6e525d] tabular-nums">
                01 Select
              </span>
              <span className="block text-[11px] font-semibold text-[#1f2421] mt-0.5 leading-tight">
                King & Queen
              </span>
            </div>
            <div className="rounded-2xl bg-[#eef7fb] border border-[#343a38]/20 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#466370] tabular-nums">
                02 Verify
              </span>
              <span className="block text-[11px] font-semibold text-[#1f2421] mt-0.5 leading-tight">
                Roll & Code
              </span>
            </div>
            <div className="rounded-2xl bg-[#f1f5e3] border border-[#343a38]/20 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#556137] tabular-nums">
                03 Vote
              </span>
              <span className="block text-[11px] font-semibold text-[#1f2421] mt-0.5 leading-tight">
                Confirm Name
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartVoting}
            className="w-full min-h-[48px] rounded-full bg-[#fbdce6] hover:bg-[#f7cad9] active:scale-[0.985] border border-[#2f3533] text-[#1f2421] font-bold text-sm px-5 py-3 flex items-center justify-center gap-2 transition-all shadow-[0_2px_0_rgba(47,53,51,0.12)] cursor-pointer"
          >
            <span>King & Queen များကြည့်ရှုရွေးချယ်မည်</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Sage Green Dashed Card: Admin Access or Quick Start */}
        {isAdmin && onOpenAdmin ? (
          <button
            type="button"
            onClick={onOpenAdmin}
            style={{ '--stagger': 3 } as React.CSSProperties}
            className="animate-staggerRise w-full text-left bg-[#dae4b8] hover:bg-[#d1ddaa] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div>
              <p className="font-bold text-sm text-[#1f2421]">Open Admin Console</p>
              <p className="text-xs text-[#3b4240]">
                Live vote standings, student list & settings
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#2f3533] shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartVoting}
            style={{ '--stagger': 3 } as React.CSSProperties}
            className="animate-staggerRise w-full text-left bg-[#dae4b8] hover:bg-[#d1ddaa] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div>
              <p className="font-bold text-sm text-[#1f2421]">Enter Voting Booth</p>
              <p className="text-xs text-[#3b4240]">
                View all 7 King & 7 Queen contestants
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#2f3533] shrink-0" />
          </button>
        )}
      </div>

      {/* Subtle Low-Contrast Footer */}
      <footer className="max-w-md w-full mx-auto pt-6 pb-1 text-center space-y-1">
        <p className="text-[11px] text-[#5e5a58]/70">
          TU Hmawbi · Fresher Welcome Voting
        </p>
        <p className="text-[10px] text-[#6d6866]/45 font-normal">
          CEIT 4th year Tay Zar Min Htay
        </p>
      </footer>
    </div>
  );
};

export default WelcomeScreen;
