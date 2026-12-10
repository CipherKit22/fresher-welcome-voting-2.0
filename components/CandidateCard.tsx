import React, { useState } from 'react';
import { Check, Crown } from 'lucide-react';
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
  const hasPhoto = Boolean(candidate.image && candidate.image.trim().length > 0 && !imgError);

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => !isDisabled && onSelect(candidate.id)}
      className={`text-left w-full group relative rounded-3xl overflow-hidden bg-white transition-all duration-150 touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isDisabled ? 'opacity-50 cursor-not-allowed' : 'active:scale-[0.98]'
      } ${
        isSelected
          ? 'ring-2 ring-sky-500 shadow-md shadow-sky-900/10'
          : 'border border-sky-200/80 hover:border-sky-300 shadow-sm shadow-sky-900/5'
      }`}
    >
      {/* Selection Checkmark */}
      <div
        className={`absolute top-3 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 ${
          isSelected
            ? 'bg-sky-600 text-white shadow-sm scale-100'
            : 'bg-white/80 text-transparent border border-sky-200 scale-90'
        }`}
      >
        <Check className="w-4 h-4 stroke-[3]" />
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
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/20 to-transparent flex flex-col justify-end p-3.5">
              <div className="text-xs font-semibold text-sky-200 mb-0.5 tabular-nums">
                {isMale ? 'King' : 'Queen'} · No. {candidate.candidateNumber}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug truncate">
                {candidate.name}
              </h3>
              <p className="text-xs text-slate-200 truncate">{candidate.major}</p>
            </div>
          </>
        ) : (
          <div
            className={`w-full h-full flex flex-col justify-between p-4 ${
              isMale
                ? 'bg-gradient-to-b from-sky-50 via-sky-100/70 to-blue-100/80'
                : 'bg-gradient-to-b from-sky-50 via-indigo-50/70 to-sky-100/80'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-sky-700 tabular-nums">
                No. {candidate.candidateNumber}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center text-center my-auto py-4">
              <div className="w-16 h-16 rounded-2xl bg-white/90 border border-sky-200/80 flex items-center justify-center text-sky-600 shadow-xs mb-3">
                <Crown className="w-8 h-8" />
              </div>
              <p className="text-xs font-semibold text-sky-700">
                {isMale ? 'King Candidate' : 'Queen Candidate'}
              </p>
            </div>

            <div className="bg-white/90 border border-sky-100 rounded-2xl p-3">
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
        <div className="bg-sky-600 text-white text-center text-xs font-semibold py-2 tracking-wide">
          Selected as {isMale ? 'King' : 'Queen'}
        </div>
      )}
    </button>
  );
};

export default CandidateCard;
