import React, { useState, useEffect } from 'react';
import { ArrowRight, Clock, Lock } from 'lucide-react';
import { Candidate, Votes } from '../types';
import CandidateCard from './CandidateCard';

interface BallotProps {
  candidates: Candidate[];
  eventStartTime: string;
  initialVotes: Votes;
  onProceedToVerify: (votes: Votes) => void;
}

const Ballot: React.FC<BallotProps> = ({
  candidates,
  eventStartTime,
  initialVotes,
  onProceedToVerify,
}) => {
  const [activeSection, setActiveSection] = useState<'Male' | 'Female'>('Male');
  const [votes, setVotes] = useState<Votes>(initialVotes);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isEventStarted, setIsEventStarted] = useState<boolean>(true);

  useEffect(() => {
    const target = new Date(eventStartTime).getTime();
    if (!target || Number.isNaN(target)) {
      setIsEventStarted(true);
      setTimeLeft(0);
      return;
    }

    const updateTimer = () => {
      const diff = Math.max(0, target - Date.now());
      setTimeLeft(diff);
      setIsEventStarted(diff === 0);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [eventStartTime]);

  const formatTime = (ms: number) => {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / 1000 / 60) % 60);
    const hours = Math.floor(ms / (1000 * 60 * 60));
    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleCandidateClick = (candidateId: string) => {
    setVotes((prev) => {
      if (activeSection === 'Male') {
        return { ...prev, male: prev.male === candidateId ? null : candidateId };
      }
      return { ...prev, female: prev.female === candidateId ? null : candidateId };
    });
  };

  const selectedMale = candidates.find((c) => c.id === votes.male) || null;
  const selectedFemale = candidates.find((c) => c.id === votes.female) || null;
  const allVotesCast = Boolean(selectedMale && selectedFemale);

  const visibleCandidates = candidates.filter((c) => c.gender === activeSection);

  const handleActionClick = () => {
    if (!selectedMale) {
      setActiveSection('Male');
      return;
    }
    if (!selectedFemale) {
      setActiveSection('Female');
      return;
    }
    if (!isEventStarted) return;
    onProceedToVerify(votes);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 pt-5 pb-32 animate-fadeIn">
      {/* Event Locked Countdown Banner */}
      {!isEventStarted && (
        <div className="mb-6 bg-white/95 border border-sky-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Voting opens shortly
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                You can browse and pre-select candidates now. Submission unlocks when the timer reaches zero.
              </p>
            </div>
          </div>
          <div className="text-2xl font-mono font-bold text-sky-900 tabular-nums">
            {formatTime(timeLeft)}
          </div>
        </div>
      )}

      {/* Heading & Section Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Select King & Queen
          </h2>
          <p className="text-sm text-slate-600">
            နှစ်သက်ရာ King (၁) ဦးနှင့် Queen (၁) ဦးကို ရွေးချယ်ပါ
          </p>
        </div>

        <div className="grid grid-cols-2 p-1.5 bg-sky-100/90 border border-sky-200/70 rounded-2xl w-full sm:w-auto sm:min-w-[270px]">
          <button
            type="button"
            onClick={() => setActiveSection('Male')}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
              activeSection === 'Male'
                ? 'bg-white text-sky-900 shadow-xs'
                : 'text-sky-800/70 hover:text-sky-900'
            }`}
          >
            King (Boys) {selectedMale ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('Female')}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
              activeSection === 'Female'
                ? 'bg-white text-sky-900 shadow-xs'
                : 'text-sky-800/70 hover:text-sky-900'
            }`}
          >
            Queen (Girls) {selectedFemale ? '✓' : ''}
          </button>
        </div>
      </div>

      {/* Candidates Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {visibleCandidates.map((candidate) => (
          <CandidateCard
            key={candidate.id}
            candidate={candidate}
            isSelected={votes.male === candidate.id || votes.female === candidate.id}
            isDisabled={false}
            onSelect={handleCandidateClick}
          />
        ))}
        {visibleCandidates.length === 0 && (
          <div className="col-span-full bg-white/90 border border-sky-200 rounded-3xl p-12 text-center text-sm text-slate-500">
            No candidates configured in code yet.
          </div>
        )}
      </div>

      {/* Compact Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-sky-200/80 px-4 py-3 shadow-[0_-4px_16px_rgba(14,116,144,0.08)]">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveSection('Male')}
              className="text-left min-w-0 cursor-pointer"
            >
              <span className="text-sky-600 block text-[11px] font-medium">King</span>
              <span className="font-semibold text-slate-900 truncate block max-w-[110px] sm:max-w-[160px]">
                {selectedMale ? `#${selectedMale.candidateNumber} ${selectedMale.name}` : 'Select'}
              </span>
            </button>
            <span className="text-sky-200" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              onClick={() => setActiveSection('Female')}
              className="text-left min-w-0 cursor-pointer"
            >
              <span className="text-sky-600 block text-[11px] font-medium">Queen</span>
              <span className="font-semibold text-slate-900 truncate block max-w-[110px] sm:max-w-[160px]">
                {selectedFemale
                  ? `#${selectedFemale.candidateNumber} ${selectedFemale.name}`
                  : 'Select'}
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={allVotesCast && !isEventStarted}
            onClick={handleActionClick}
            className={`min-h-[44px] px-5 py-2.5 rounded-2xl font-semibold text-sm flex items-center gap-2 shrink-0 transition-all whitespace-nowrap cursor-pointer ${
              allVotesCast && !isEventStarted
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm shadow-sky-600/20 active:scale-[0.98]'
            }`}
          >
            {allVotesCast && !isEventStarted ? (
              <>
                <Lock className="w-4 h-4" />
                <span>Voting Locked</span>
              </>
            ) : !selectedMale ? (
              <span>Select King</span>
            ) : !selectedFemale ? (
              <>
                <span>Next: Choose Queen</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Ballot;
