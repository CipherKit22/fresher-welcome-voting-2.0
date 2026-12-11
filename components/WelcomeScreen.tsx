import React, { useState } from 'react';
import { ArrowRight, Info, ShieldCheck } from 'lucide-react';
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
    <div className="min-h-screen flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="max-w-3xl w-full mx-auto space-y-5 my-auto">
        <div className="bg-white/90 backdrop-blur-md rounded-[28px] border border-sky-200/75 shadow-[0_16px_42px_rgba(14,116,144,0.08)] p-6 sm:p-10 space-y-6">
          {/* Unbordered Crest Logo & Title */}
          <div className="flex flex-col items-center text-center space-y-3.5">
            {!logoHidden && (
              <img
                src={APP_LOGO_PATH}
                alt="TU Hmawbi Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoHidden(true)}
                className="w-24 h-28 sm:w-28 sm:h-32 object-contain drop-shadow-xs animate-softFloat"
              />
            )}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-sky-700 tracking-wide">
                Technological University (Hmawbi) · Fresher Welcome
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
                King & Queen Voting
              </h1>
            </div>
          </div>

          {/* Telegram Account Card */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 rounded-2xl bg-sky-50/75 border border-sky-100 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white border border-sky-200/70 flex items-center justify-center text-sky-600 shrink-0 shadow-2xs">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate leading-tight">
                  {telegramUser.telegramName}
                </p>
                {telegramUser.telegramUsername && (
                  <p className="text-xs text-sky-700 truncate">
                    {telegramUser.telegramUsername}
                  </p>
                )}
              </div>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 bg-white/80 px-2.5 py-1 rounded-lg border border-sky-100">
              ID: {telegramUser.telegramUserId}
            </span>
          </div>

          {sessionError && (
            <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Telegram verification failed: {sessionError}
            </div>
          )}

          {/* Rules Summary */}
          <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/50 border border-sky-100/90 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Info className="w-4 h-4 text-sky-600 shrink-0" />
              <span>စည်းမျဉ်းစည်းကမ်းများ · Voting Rules</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {rulesNotice}
            </p>
          </div>

          {/* 3-Step Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div
              style={{ '--stagger': 1 } as React.CSSProperties}
              className="animate-staggerRise p-4 rounded-2xl bg-white border border-sky-100 shadow-2xs space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-800 font-bold text-xs flex items-center justify-center tabular-nums">
                  01
                </span>
                <span className="text-xs font-semibold text-sky-800">Select</span>
              </div>
              <p className="text-slate-700 font-medium text-xs sm:text-sm leading-snug">
                King နှင့် Queen ကို ဦးစွာရွေးချယ်ပါ
              </p>
            </div>
            <div
              style={{ '--stagger': 2 } as React.CSSProperties}
              className="animate-staggerRise p-4 rounded-2xl bg-white border border-sky-100 shadow-2xs space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-800 font-bold text-xs flex items-center justify-center tabular-nums">
                  02
                </span>
                <span className="text-xs font-semibold text-sky-800">Verify</span>
              </div>
              <p className="text-slate-700 font-medium text-xs sm:text-sm leading-snug">
                Year, Major, Roll No နှင့် Major Passcode ထည့်ပါ
              </p>
            </div>
            <div
              style={{ '--stagger': 3 } as React.CSSProperties}
              className="animate-staggerRise p-4 rounded-2xl bg-white border border-sky-100 shadow-2xs space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-800 font-bold text-xs flex items-center justify-center tabular-nums">
                  03
                </span>
                <span className="text-xs font-semibold text-sky-800">Confirm</span>
              </div>
              <p className="text-slate-700 font-medium text-xs sm:text-sm leading-snug">
                သင်၏အမည်ကို အတည်ပြုပြီး မဲပေးပါ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartVoting}
            className="w-full min-h-[52px] bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 active:scale-[0.99] text-white font-semibold text-base rounded-2xl px-6 py-3.5 flex items-center justify-center gap-2.5 transition-all shadow-md shadow-sky-500/20 cursor-pointer"
          >
            <span>King & Queen များကြည့်ရှုရွေးချယ်မည်</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-3xl w-full mx-auto pt-5 pb-2 flex items-center justify-between text-xs text-slate-500">
        <span>Students Only · TU Hmawbi</span>
        {isAdmin && onOpenAdmin ? (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[40px] px-3 font-semibold text-sky-700 hover:text-sky-900 underline-offset-4 hover:underline cursor-pointer"
          >
            Admin Console
          </button>
        ) : (
          <span>Fresher Welcome Voting</span>
        )}
      </footer>
    </div>
  );
};

export default WelcomeScreen;
