import React from 'react';
import { CheckCircle2, Crown, ShieldCheck } from 'lucide-react';
import { SubmitVoteReceipt } from '../services/apiService';

interface VoteReceiptProps {
  receipt: SubmitVoteReceipt;
  onBackHome: () => void;
}

const VoteReceipt: React.FC<VoteReceiptProps> = ({ receipt, onBackHome }) => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8 animate-fadeIn">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6 text-center">
        <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900">Vote Recorded</h2>
          <p className="text-sm text-slate-600 mt-1">
            သင်၏မဲပေးမှုကို အောင်မြင်စွာ မှတ်တမ်းတင်ပြီးပါပြီ။
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-3 text-sm">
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
          <div className="border-t border-slate-200 pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                King
              </span>
              <span className="font-semibold text-slate-900">{receipt.kingName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                Queen
              </span>
              <span className="font-semibold text-slate-900">{receipt.queenName}</span>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-3 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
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
          className="w-full min-h-[48px] bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl py-3 px-6 transition-colors cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default VoteReceipt;
