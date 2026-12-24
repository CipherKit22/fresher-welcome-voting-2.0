import React from 'react';
import { CheckCircle2, Crown, ShieldCheck } from 'lucide-react';
import { SubmitVoteReceipt } from '../services/apiService';
import { HogwartsDivider, VintageCorners } from './HogwartsDecor';

interface VoteReceiptProps {
  receipt: SubmitVoteReceipt;
  onBackHome: () => void;
}

const VoteReceipt: React.FC<VoteReceiptProps> = ({ receipt, onBackHome }) => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8 animate-fadeIn">
      <div className="relative w-full max-w-md hp-parchment border-[1.5px] border-dashed border-[#8c6723] rounded-[26px] p-6 sm:p-8 space-y-6 text-center text-[#2a1d12]">
        <VintageCorners />
        <div className="w-16 h-16 rounded-full hp-wax-seal border-2 border-[#d4af37] text-[#d4af37] flex items-center justify-center mx-auto animate-popIn animate-lumos">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-[#2a1d12]">Vote Recorded</h2>
          <p className="text-sm text-[#59422f] mt-1">
            သင်၏မဲပေးမှုကို အောင်မြင်စွာ မှတ်တမ်းတင်ပြီးပါပြီ။
          </p>
        </div>

        <HogwartsDivider />

        <div className="bg-[#efe2c6] border-[1.5px] border-dashed border-[#8c6723]/75 rounded-[20px] p-4 sm:p-5 text-left space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#59422f]">Voter</span>
            <span className="font-bold text-[#2a1d12] text-right">
              {receipt.studentName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#59422f]">Class</span>
            <span className="font-semibold text-[#2a1d12] text-right">
              {receipt.year} · {receipt.major} · Roll {receipt.rollNumber}
            </span>
          </div>
          <div className="border-t border-dashed border-[#8c6723]/40 pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#59422f] inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#740001]" />
                King
              </span>
              <span className="font-bold text-[#2a1d12]">{receipt.kingName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#59422f] inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#740001]" />
                Queen
              </span>
              <span className="font-bold text-[#2a1d12]">{receipt.queenName}</span>
            </div>
          </div>
          <div className="border-t border-dashed border-[#8c6723]/40 pt-3 flex items-start gap-2 text-xs text-[#59422f]">
            <ShieldCheck className="w-4 h-4 text-[#1a472a] shrink-0 mt-0.5" />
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
          className="w-full min-h-[48px] bg-[#740001] hover:bg-[#8e1112] border border-[#d4af37] text-[#f7e7c4] font-bold text-sm rounded-full py-3 px-6 transition-all shadow-[0_4px_12px_rgba(116,0,1,0.3)] cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default VoteReceipt;
