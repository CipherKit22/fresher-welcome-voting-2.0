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
      <div className="w-full max-w-md bg-[#fffefe] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[26px] p-6 sm:p-8 shadow-[0_10px_28px_rgba(45,40,42,0.06)] space-y-6 text-center">
        <div className="w-16 h-16 rounded-full bg-[#dae4b8] border border-[#2f3533] text-[#1f2421] flex items-center justify-center mx-auto shadow-2xs animate-popIn">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[#1f2421]">Vote Recorded</h2>
          <p className="text-sm text-[#4a4f4d] mt-1">
            သင်၏မဲပေးမှုကို အောင်မြင်စွာ မှတ်တမ်းတင်ပြီးပါပြီ။
          </p>
        </div>

        <div className="bg-[#dff0f8]/70 border-[1.5px] border-dashed border-[#343a38]/60 rounded-[20px] p-4 sm:p-5 text-left space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#4a4f4d]">Voter</span>
            <span className="font-bold text-[#1f2421] text-right">
              {receipt.studentName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#4a4f4d]">Class</span>
            <span className="font-semibold text-[#1f2421] text-right">
              {receipt.year} · {receipt.major} · Roll {receipt.rollNumber}
            </span>
          </div>
          <div className="border-t border-dashed border-[#343a38]/35 pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#4a4f4d] inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#1f2421]" />
                King
              </span>
              <span className="font-bold text-[#1f2421]">{receipt.kingName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#4a4f4d] inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#1f2421]" />
                Queen
              </span>
              <span className="font-bold text-[#1f2421]">{receipt.queenName}</span>
            </div>
          </div>
          <div className="border-t border-dashed border-[#343a38]/35 pt-3 flex items-start gap-2 text-xs text-[#4a4f4d]">
            <ShieldCheck className="w-4 h-4 text-[#1f2421] shrink-0 mt-0.5" />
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
          className="w-full min-h-[48px] bg-[#fbdce6] hover:bg-[#f7cad9] border border-[#2f3533] text-[#1f2421] font-bold text-sm rounded-full py-3 px-6 transition-all shadow-[0_2px_0_rgba(47,53,51,0.12)] cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default VoteReceipt;
