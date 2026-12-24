import React, { useState } from 'react';
import { Check, Crown } from 'lucide-react';
import { Candidate } from '../types';

interface CandidateCardProps {
  candidate: Candidate;
  isSelected: boolean;
  isDisabled: boolean;
  staggerIndex?: number;
  onSelect: (id: string) => void;
}

const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  isSelected,
  isDisabled,
  staggerIndex = 0,
  onSelect,
}) => {
  const [imgError, setImgError] = useState(false);
  const isMale = candidate.gender === 'Male';
  const hasPhoto = Boolean(candidate.image && candidate.image.trim().length > 0 && !imgError);

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => !isDisabled && onSelect(candidate.id)}
      style={{ '--stagger': Math.min(staggerIndex, 8) } as React.CSSProperties}
      className={`animate-staggerRise text-left w-full group relative rounded-[22px] overflow-hidden bg-[#181d2b] transition-all duration-200 touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] ${
        isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-1 active:scale-[0.985]'
      } ${
        isSelected
          ? isMale
            ? 'border-2 border-[#d4af37] ring-2 ring-[#3b6ca8] shadow-[0_10px_24px_rgba(212,175,55,0.22)]'
            : 'border-2 border-[#d4af37] ring-2 ring-[#9e1b1b] shadow-[0_10px_24px_rgba(212,175,55,0.22)]'
          : 'border-[1.5px] border-dashed border-[#d4af37]/45 hover:border-[#d4af37] shadow-[0_4px_14px_rgba(0,0,0,0.3)]'
      }`}
    >
      {/* Top Row: Candidate Number + Selection Checkmark */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <span className="px-2.5 py-1 rounded-full bg-[#f5ebd6]/95 text-[11px] font-bold text-[#2a1d12] border border-[#8c6723] shadow-2xs tabular-nums">
          No. {candidate.candidateNumber}
        </span>

        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
            isSelected
              ? isMale
                ? 'bg-[#1b3557] text-[#d4af37] border border-[#d4af37] shadow-sm scale-100 animate-popIn'
                : 'bg-[#740001] text-[#d4af37] border border-[#d4af37] shadow-sm scale-100 animate-popIn'
              : 'bg-[#121622]/80 text-transparent border border-[#d4af37]/45 scale-95'
          }`}
        >
          <Check className="w-4 h-4 stroke-[3]" />
        </div>
      </div>

      <div className="relative aspect-[3/4]">
        {hasPhoto ? (
          <>
            <img
              src={candidate.image}
              alt={`${candidate.name} - ${candidate.major}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0e111a]/92 via-[#0e111a]/20 to-transparent flex flex-col justify-end p-3.5 sm:p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#d4af37] mb-0.5">
                {isMale ? 'King Candidate' : 'Queen Candidate'}
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#f5ebd6] leading-snug truncate">
                {candidate.name}
              </h3>
              <p className="text-xs text-[#d8c8a8] truncate">{candidate.major}</p>
            </div>
          </>
        ) : (
          <div
            className={`w-full h-full flex flex-col justify-between p-4 pt-14 ${
              isMale ? 'bg-[#162033]' : 'bg-[#2a1216]'
            }`}
          >
            <div className="flex flex-col items-center justify-center text-center my-auto py-4">
              <div className="w-16 h-16 rounded-2xl bg-[#f5ebd6] border border-dashed border-[#8c6723] flex items-center justify-center text-[#740001] shadow-2xs mb-3">
                <Crown className="w-8 h-8" />
              </div>
              <p className="text-xs font-bold text-[#d4af37]">
                {isMale ? 'King Candidate' : 'Queen Candidate'}
              </p>
            </div>

            <div className="bg-[#f5ebd6] border border-dashed border-[#8c6723] rounded-2xl p-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#2a1d12] leading-snug truncate">
                {candidate.name}
              </h3>
              <p className="text-xs text-[#59422f] font-medium truncate mt-0.5">
                {candidate.major}
              </p>
            </div>
          </div>
        )}
      </div>

      {isSelected && (
        <div
          className={`text-[#f5ebd6] border-t border-[#d4af37] text-center text-xs font-bold py-2 tracking-wide ${
            isMale ? 'bg-[#1b3557]' : 'bg-[#740001]'
          }`}
        >
          Selected as {isMale ? 'King' : 'Queen'}
        </div>
      )}
    </button>
  );
};

export default CandidateCard;
