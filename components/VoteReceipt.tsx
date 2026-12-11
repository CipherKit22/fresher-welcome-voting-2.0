import React from 'react';
import { CheckCircle2, Crown, ShieldCheck, Sparkles } from 'lucide-react';
import { SubmitVoteReceipt } from '../services/apiService';

interface VoteReceiptProps {
  receipt: SubmitVoteReceipt;
  onBackHome: () => void;
}

const VoteReceipt: React.FC<VoteReceiptProps> = ({ receipt, onBackHome }) => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8 animate-fadeIn">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-md border border-sky-200/80 rounded-[28px] p-6 sm:p-8 shadow-[0_16px_40px_rgba(14,116,144,0.09)] space-y-6 text-center">
        <div className="relative w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-8 h-8" />
          <Sparkles className="w-4 h-4 text-sky-500 absolute -top-1.5 -right-1.5" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900">Vote Recorded</h2>
          <p className="text-sm text-slate-600 mt-1">
            သင်၏မဲပေးမှုကို အောင်မြင်စွာ မှတ်တမ်းတင်ပြီးပါပြီ။
          </p>
        </div>

        <div className="bg-sky-50/75 border border-sky-100 rounded-2xl p-4 sm:p-5 text-left space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Voter</span>
            <span className="font-semibold text-slate-900 text-right">
              {receipt.studentName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Class</span>
            <span className="font-medium text-slate-800 text-right">
              {receipt.year} · {receipt.major} · Roll {receipt.rollNumber}
            </span>
          </div>
          <div className="border-t border-dashed border-sky-200 pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-sky-600" />
                King
              </span>
              <span className="font-semibold text-slate-900">{receipt.kingName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-sky-600" />
                Queen
              </span>
              <span className="font-semibold text-slate-900">{receipt.queenName}</span>
            </div>
          </div>
          <div className="border-t border-dashed border-sky-200 pt-3 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <span>
              Linked to {receipt.telegramName}{' '}
              {receipt.telegramUsername ? `(${receipt.telegramUsername})` : ''} · ID{' '}
              {receipt.telegramUserId}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="w-full min-h-[48px] bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-semibold text-sm rounded-2xl py-3 px-6 transition-all shadow-sm shadow-sky-500/20 cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default VoteReceipt;
