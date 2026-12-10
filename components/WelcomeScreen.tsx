import React from 'react';
import { ArrowRight, ShieldCheck, Info } from 'lucide-react';
import { TelegramUserInfo } from '../types';

interface WelcomeScreenProps {
  telegramUser: TelegramUserInfo;
  rulesNotice: string;
  onStartVoting: () => void;
  onAdminClick: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  telegramUser,
  rulesNotice,
  onStartVoting,
  onAdminClick,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Hero Card */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="relative h-48 sm:h-64 w-full bg-slate-900">
            <img
              src="/src/assets/images/ceremony_hero_banner_1796904566983.jpg"
              alt="TU Hmawbi Fresher Welcome Gala Auditorium"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8 flex items-end gap-4">
              <img
                src="/src/assets/images/university_crest_1796904567328.jpg"
                alt="TU Hmawbi Crest"
                referrerPolicy="no-referrer"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-white/20 bg-white shrink-0"
              />
              <div>
                <p className="text-xs font-medium text-amber-300 tracking-wide">
                  TU Hmawbi · Telegram Voting Mini App
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
                  Fresher Welcome King & Queen Voting
                </h1>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8 space-y-6">
            {/* Telegram Identity Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-slate-800 shrink-0" />
                <span className="font-medium text-slate-900">
                  {telegramUser.telegramName}
                </span>
                {telegramUser.telegramUsername && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{telegramUser.telegramUsername}</span>
                  </>
                )}
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                ID: {telegramUser.telegramUserId}
              </span>
            </div>

            {/* Rules Summary */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                <span>စည်းမျဉ်းစည်းကမ်းများ · Voting Rules</span>
              </div>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                {rulesNotice}
              </p>
            </div>

            {/* How it works */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-xs font-semibold text-amber-700 mb-1">01. Select</p>
                <p className="text-slate-700 font-medium">
                  King နှင့် Queen ကို ဦးစွာရွေးချယ်ပါ
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-xs font-semibold text-amber-700 mb-1">02. Verify</p>
                <p className="text-slate-700 font-medium">
                  Year, Major, Roll No နှင့် Major Passcode ထည့်ပါ
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-xs font-semibold text-amber-700 mb-1">03. Confirm</p>
                <p className="text-slate-700 font-medium">
                  သင်၏အမည်ကို အတည်ပြုပြီး မဲပေးပါ
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartVoting}
              className="w-full min-h-[48px] bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-semibold text-base rounded-xl px-6 py-3.5 flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <span>King & Queen များကြည့်ရှုရွေးချယ်မည်</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-4xl w-full mx-auto pt-6 pb-2 flex items-center justify-between text-xs text-slate-500">
        <span>Students Only · TU Hmawbi</span>
        <button
          type="button"
          onClick={onAdminClick}
          className="min-h-[40px] px-3 font-medium text-slate-600 hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
        >
          Admin Portal
        </button>
      </footer>
    </div>
  );
};

export default WelcomeScreen;
