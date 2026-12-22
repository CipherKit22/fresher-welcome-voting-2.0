import React, { useState, useEffect } from 'react';
import { ArrowRight, Check, Clock, Crown, Lock, Sparkles } from 'lucide-react';
import { Candidate, Votes, VotingStatusConfig } from '../types';
import CandidateCard from './CandidateCard';

interface BallotProps {
  candidates: Candidate[];
  eventStartTime: string;
  votingStatusConfig?: VotingStatusConfig;
  initialVotes: Votes;
  onProceedToVerify: (votes: Votes) => void;
}

const Ballot: React.FC<BallotProps> = ({
  candidates,
  eventStartTime,
  votingStatusConfig,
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
        <div className="mb-6 bg-[#dff0f8] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fffefe] border border-[#2f3533]/40 flex items-center justify-center text-[#1f2421] shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1f2421]">
                {votingStatusConfig?.lockReason?.trim()
                  ? `Voting Locked · ${votingStatusConfig.lockReason.trim()}`
                  : 'Voting opens shortly'}
              </h2>
              <p className="text-xs text-[#3b4240] mt-0.5">
                You can browse and pre-select candidates now. Submission unlocks when the timer reaches zero.
              </p>
            </div>
          </div>
          <div className="text-2xl font-mono font-bold text-[#1f2421] tabular-nums bg-[#fffefe]/80 px-3.5 py-1.5 rounded-xl border border-[#2f3533]/25">
            {formatTime(timeLeft)}
          </div>
        </div>
      )}

      {/* Heading & Section Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1f2421]">
              Select King & Queen
            </h2>
            {isEventStarted && votingStatusConfig?.unlockLabel?.trim() && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eef6e6] border border-[#4c6b36]/50 text-[11px] font-bold text-[#2d421f]">
                <Sparkles className="w-3 h-3" />
                {votingStatusConfig.unlockLabel.trim()}
              </span>
            )}
          </div>
          <p className="text-sm text-[#4a4f4d] mt-0.5">
            နှစ်သက်ရာ King (၁) ဦးနှင့် Queen (၁) ဦးကို ရွေးချယ်ပါ
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#fffefe] border-[1.5px] border-dashed border-[#343a38]/70 rounded-full w-full sm:w-auto sm:min-w-[300px] shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveSection('Male')}
            className={`min-h-[42px] px-4 py-2 text-sm font-bold rounded-full transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSection === 'Male'
                ? 'bg-[#dff0f8] text-[#1f2421] border border-[#2f3533] shadow-2xs'
                : 'text-[#4a4f4d] border border-transparent hover:bg-[#fdf3f7]'
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>King</span>
            {selectedMale && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('Female')}
            className={`min-h-[42px] px-4 py-2 text-sm font-bold rounded-full transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSection === 'Female'
                ? 'bg-[#fbdce6] text-[#1f2421] border border-[#2f3533] shadow-2xs'
                : 'text-[#4a4f4d] border border-transparent hover:bg-[#fdf3f7]'
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>Queen</span>
            {selectedFemale && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </button>
        </div>
      </div>

      {/* Candidates Grid */}
      <div
        key={activeSection}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5"
      >
        {visibleCandidates.map((candidate, idx) => (
          <CandidateCard
            key={candidate.id}
            candidate={candidate}
            staggerIndex={idx}
            isSelected={votes.male === candidate.id || votes.female === candidate.id}
            isDisabled={false}
            onSelect={handleCandidateClick}
          />
        ))}
        {visibleCandidates.length === 0 && (
          <div className="col-span-full bg-[#fffefe] border-[1.5px] border-dashed border-[#343a38]/70 rounded-[22px] p-12 text-center text-sm text-[#4a4f4d]">
            No candidates configured in code yet.
          </div>
        )}
      </div>

      {/* Compact Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#fffefe]/95 backdrop-blur-md border-t-[1.5px] border-dashed border-[#343a38]/55 px-4 py-3 shadow-[0_-8px_24px_rgba(45,40,42,0.06)]">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveSection('Male')}
              className={`text-left min-w-0 px-3 py-1.5 rounded-2xl border transition-colors cursor-pointer ${
                activeSection === 'Male'
                  ? 'bg-[#dff0f8] border-[#2f3533]/60'
                  : 'border-transparent hover:bg-[#dff0f8]/50'
              }`}
            >
              <span className="text-[#455a64] block text-[10px] font-bold uppercase tracking-wider">
                King
              </span>
              <span className="font-extrabold text-sm sm:text-base text-[#1f2421] tabular-nums whitespace-nowrap block">
                {selectedMale ? `No. ${selectedMale.candidateNumber}` : 'Select'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('Female')}
              className={`text-left min-w-0 px-3 py-1.5 rounded-2xl border transition-colors cursor-pointer ${
                activeSection === 'Female'
                  ? 'bg-[#fbdce6] border-[#2f3533]/60'
                  : 'border-transparent hover:bg-[#fbdce6]/50'
              }`}
            >
              <span className="text-[#6e4a57] block text-[10px] font-bold uppercase tracking-wider">
                Queen
              </span>
              <span className="font-extrabold text-sm sm:text-base text-[#1f2421] tabular-nums whitespace-nowrap block">
                {selectedFemale ? `No. ${selectedFemale.candidateNumber}` : 'Select'}
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={allVotesCast && !isEventStarted}
            onClick={handleActionClick}
            className={`min-h-[46px] px-5 py-2.5 rounded-full font-bold text-sm flex items-center gap-2 shrink-0 transition-all whitespace-nowrap cursor-pointer ${
              allVotesCast && !isEventStarted
                ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                : 'bg-[#fbdce6] hover:bg-[#f7cad9] border border-[#2f3533] text-[#1f2421] shadow-[0_2px_0_rgba(47,53,51,0.12)] active:scale-[0.98]'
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
