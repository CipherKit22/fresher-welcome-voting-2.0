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
      className={`animate-staggerRise text-left w-full group relative rounded-[24px] overflow-hidden bg-white transition-all duration-200 touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-1 active:scale-[0.985]'
      } ${
        isSelected
          ? 'ring-2 ring-sky-500 ring-offset-2 ring-offset-[#eef6ff] shadow-[0_12px_28px_rgba(2,132,199,0.18)]'
          : 'border border-sky-200/80 hover:border-sky-300 shadow-[0_6px_20px_rgba(14,116,144,0.06)]'
      }`}
    >
      {/* Top Row: Candidate Number + Selection Checkmark */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <span className="px-2.5 py-1 rounded-xl bg-white/90 backdrop-blur-md text-[11px] font-bold text-sky-900 border border-sky-100/80 shadow-2xs tabular-nums">
          No. {candidate.candidateNumber}
        </span>

        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 ${
            isSelected
              ? 'bg-sky-600 text-white shadow-sm scale-100 animate-popIn'
              : 'bg-white/85 backdrop-blur-sm text-transparent border border-sky-200/80 scale-95'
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
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/15 to-transparent flex flex-col justify-end p-3.5 sm:p-4">
              <div className="text-[11px] font-semibold text-sky-200 mb-0.5 tracking-wide">
                {isMale ? 'King Candidate' : 'Queen Candidate'}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug truncate">
                {candidate.name}
              </h3>
              <p className="text-xs text-sky-100/90 truncate">{candidate.major}</p>
            </div>
          </>
        ) : (
          <div
            className={`w-full h-full flex flex-col justify-between p-4 pt-14 ${
              isMale
                ? 'bg-gradient-to-b from-sky-50 via-sky-100/70 to-blue-100/80'
                : 'bg-gradient-to-b from-sky-50 via-indigo-50/70 to-sky-100/80'
            }`}
          >
            <div className="flex flex-col items-center justify-center text-center my-auto py-4">
              <div className="w-16 h-16 rounded-2xl bg-white/95 border border-sky-200/80 flex items-center justify-center text-sky-600 shadow-xs mb-3">
                <Crown className="w-8 h-8" />
              </div>
              <p className="text-xs font-semibold text-sky-700">
                {isMale ? 'King Candidate' : 'Queen Candidate'}
              </p>
            </div>

            <div className="bg-white/95 border border-sky-100 rounded-2xl p-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug truncate">
                {candidate.name}
              </h3>
              <p className="text-xs text-sky-700 font-medium truncate mt-0.5">
                {candidate.major}
              </p>
            </div>
          </div>
        )}
      </div>

      {isSelected && (
        <div className="bg-gradient-to-r from-sky-500 to-blue-600 text-white text-center text-xs font-semibold py-2 tracking-wide">
          Selected as {isMale ? 'King' : 'Queen'}
        </div>
      )}
    </button>
  );
};

export default CandidateCard;
