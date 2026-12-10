import React from 'react';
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
  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="max-w-3xl w-full mx-auto space-y-6 my-auto">
        <div className="bg-white/95 rounded-3xl border border-sky-200/80 shadow-sm shadow-sky-900/5 p-6 sm:p-10 space-y-7">
          {/* Single Logo Header */}
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-2 rounded-3xl bg-sky-50 border border-sky-100">
              <img
                src={APP_LOGO_PATH}
                alt="TU Hmawbi Logo"
                referrerPolicy="no-referrer"
                onError={(e) => e.currentTarget.classList.add('hidden')}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover bg-white"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-sky-700 tracking-wide">
                TU Hmawbi · Telegram Voting App
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
                Fresher Welcome King & Queen Voting
              </h1>
            </div>
          </div>

          {/* Telegram Account Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-sky-50/70 border border-sky-100 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
              <span className="font-semibold text-slate-900 truncate">
                {telegramUser.telegramName}
              </span>
              {telegramUser.telegramUsername && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-700 truncate">
                    {telegramUser.telegramUsername}
                  </span>
                </>
              )}
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
              ID: {telegramUser.telegramUserId}
            </span>
          </div>

          {sessionError && (
            <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Telegram verification failed ({sessionError}). Check that{' '}
              <span className="font-mono">TELEGRAM_BOT_TOKEN</span> matches your bot.
            </div>
          )}

          {/* Rules Summary */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Info className="w-4 h-4 text-sky-600 shrink-0" />
              <span>စည်းမျဉ်းစည်းကမ်းများ · Voting Rules</span>
            </div>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {rulesNotice}
            </p>
          </div>

          {/* 3-Step Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-100">
              <p className="text-xs font-semibold text-sky-700 mb-1">01. Select</p>
              <p className="text-slate-700 font-medium">
                King နှင့် Queen ကို ဦးစွာရွေးချယ်ပါ
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-100">
              <p className="text-xs font-semibold text-sky-700 mb-1">02. Verify</p>
              <p className="text-slate-700 font-medium">
                Year, Major, Roll No နှင့် Major Passcode ထည့်ပါ
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-100">
              <p className="text-xs font-semibold text-sky-700 mb-1">03. Confirm</p>
              <p className="text-slate-700 font-medium">
                သင်၏အမည်ကို အတည်ပြုပြီး မဲပေးပါ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartVoting}
            className="w-full min-h-[50px] bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-semibold text-base rounded-2xl px-6 py-3.5 flex items-center justify-center gap-2 transition-all shadow-sm shadow-sky-600/20 cursor-pointer"
          >
            <span>King & Queen များကြည့်ရှုရွေးချယ်မည်</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-3xl w-full mx-auto pt-6 pb-2 flex items-center justify-between text-xs text-slate-500">
        <span>Students Only · TU Hmawbi</span>
        {isAdmin && onOpenAdmin ? (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[40px] px-3 font-medium text-sky-700 hover:text-sky-900 underline-offset-4 hover:underline cursor-pointer"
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
