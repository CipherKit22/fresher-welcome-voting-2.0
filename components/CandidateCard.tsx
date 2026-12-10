import React, { useState } from 'react';
import { Check, User } from 'lucide-react';
import { Candidate } from '../types';

interface CandidateCardProps {
  candidate: Candidate;
  isSelected: boolean;
  isDisabled: boolean;
  onSelect: (id: string) => void;
}

const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  isSelected,
  isDisabled,
  onSelect,
}) => {
  const [imgError, setImgError] = useState(false);
  const isMale = candidate.gender === 'Male';

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => !isDisabled && onSelect(candidate.id)}
      className={`text-left w-full group relative rounded-2xl overflow-hidden bg-white transition-all duration-150 touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
        isDisabled ? 'opacity-50 cursor-not-allowed' : 'active:scale-[0.98]'
      } ${
        isSelected
          ? 'ring-2 ring-amber-600 shadow-md'
          : 'border border-slate-200 hover:border-slate-300 shadow-sm'
      }`}
    >
      {/* Selection Checkmark */}
      <div
        className={`absolute top-3 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 ${
          isSelected
            ? 'bg-amber-600 text-white shadow-md scale-100'
            : 'bg-slate-900/40 text-white/0 border border-white/50 scale-90'
        }`}
      >
        <Check className="w-4 h-4 stroke-[3]" />
      </div>

      <div className="relative aspect-[3/4] bg-slate-100">
        {!imgError && candidate.image ? (
          <img
            src={candidate.image}
            alt={`${candidate.name} - ${candidate.major}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-4 text-center">
            <User className="w-10 h-10 mb-2" />
            <span className="text-xs font-medium text-slate-500">
              #{candidate.candidateNumber} {candidate.name}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/25 to-transparent flex flex-col justify-end p-3.5">
          <div className="text-xs font-medium text-amber-300 mb-0.5 tabular-nums">
            {isMale ? 'King' : 'Queen'} · No. {candidate.candidateNumber}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-white leading-snug truncate">
            {candidate.name}
          </h3>
          <p className="text-xs text-slate-200 truncate">{candidate.major}</p>
        </div>
      </div>

      {isSelected && (
        <div className="bg-amber-600 text-white text-center text-xs font-semibold py-2 tracking-wide">
          Selected as {isMale ? 'King' : 'Queen'}
        </div>
      )}
    </button>
  );
};

export default CandidateCard;
