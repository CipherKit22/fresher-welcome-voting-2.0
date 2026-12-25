import React, { useState, useEffect } from 'react';
import { ArrowRight, Check, Clock, Crown, Lock } from 'lucide-react';
import { Candidate, Votes, VotingStatusConfig } from '../types';
import CandidateCard from './CandidateCard';

interface BallotProps {
  candidates: Candidate[];
  eventStartTime: string;
  votingStatusConfig?: VotingStatusConfig;
  isTelegram?: boolean;
  initialVotes: Votes;
  onProceedToVerify: (votes: Votes) => void;
}

const Ballot: React.FC<BallotProps> = ({
  candidates,
  eventStartTime,
  votingStatusConfig,
  isTelegram = true,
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
    if (!isTelegram) return;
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
    if (!isTelegram) return;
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
      {/* Web Browser View-Only Notice */}
      {!isTelegram && (
        <div className="mb-6 bg-[#2a1216]/95 border border-[#d4af37]/70 rounded-lg p-4 sm:p-5 flex items-start gap-3 shadow-lg">
          <div className="w-10 h-10 rounded-md bg-[#161b28] border border-[#d4af37]/50 flex items-center justify-center text-[#d4af37] shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="font-display text-sm font-bold text-[#e6c665] uppercase tracking-wider">
              View-Only Mode · Open in Telegram to Vote
            </h2>
            <p className="text-xs text-[#e6d5c1] leading-relaxed">
              Web Browser မှ King နှင့် Queen များကိုသာ ကြည့်ရှုနိုင်ပါသည်။ မဲပေးရန် ဤ App ကို Telegram Bot မှတစ်ဆင့် ဖွင့်လှစ်ပေးပါ။
            </p>
          </div>
        </div>
      )}

      {/* Event Locked Countdown Banner */}
      {!isEventStarted && (
        <div className="mb-6 bg-[#2a1216]/95 border border-[#d4af37]/65 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-md bg-[#161b28] border border-[#d4af37]/50 flex items-center justify-center text-[#d4af37] shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#f5ebd6] uppercase tracking-wider">
                {votingStatusConfig?.lockReason?.trim()
                  ? `Voting Locked · ${votingStatusConfig.lockReason.trim()}`
                  : 'Voting opens shortly'}
              </h2>
              <p className="text-xs text-[#d8c8a8] mt-0.5">
                You can browse and pre-select candidates now. Submission unlocks when the timer reaches zero.
              </p>
            </div>
          </div>
          <div className="text-2xl font-mono font-bold text-[#f5ebd6] tabular-nums bg-[#121622] px-3.5 py-1.5 rounded-md border border-[#d4af37]/45">
            {formatTime(timeLeft)}
          </div>
        </div>
      )}

      {/* Heading & Section Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-harry text-3xl sm:text-4xl text-[#f5ebd6] leading-none drop-shadow-[0_2px_10px_rgba(212,175,55,0.32)]">
              Select King &amp; Queen
            </h2>
            {isEventStarted && votingStatusConfig?.unlockLabel?.trim() && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-sm bg-[#163022] border border-[#d4af37]/60 font-display text-[10px] font-bold uppercase tracking-wider text-[#f5ebd6]">
                {votingStatusConfig.unlockLabel.trim()}
              </span>
            )}
          </div>
          <p className="text-sm text-[#d8c8a8] mt-0.5">
            နှစ်သက်ရာ King (၁) ဦးနှင့် Queen (၁) ဦးကို ရွေးချယ်ပါ
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#161b28] border border-[#d4af37]/55 rounded-lg w-full sm:w-auto sm:min-w-[300px] shadow-md">
          <button
            type="button"
            onClick={() => setActiveSection('Male')}
            className={`min-h-[42px] px-4 py-2 font-display text-xs sm:text-sm font-bold uppercase tracking-wider rounded-md transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSection === 'Male'
                ? 'bg-[#1b3557] text-[#f5ebd6] border border-[#d4af37] shadow-2xs'
                : 'text-[#c9b896] border border-transparent hover:bg-[#1e2638]'
            }`}
          >
            <Crown className="w-4 h-4 text-[#d4af37]" />
            <span>King</span>
            {selectedMale && <Check className="w-3.5 h-3.5 stroke-[3] text-[#d4af37]" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('Female')}
            className={`min-h-[42px] px-4 py-2 font-display text-xs sm:text-sm font-bold uppercase tracking-wider rounded-md transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSection === 'Female'
                ? 'bg-[#740001] text-[#f5ebd6] border border-[#d4af37] shadow-2xs'
                : 'text-[#c9b896] border border-transparent hover:bg-[#2a1820]'
            }`}
          >
            <Crown className="w-4 h-4 text-[#d4af37]" />
            <span>Queen</span>
            {selectedFemale && <Check className="w-3.5 h-3.5 stroke-[3] text-[#d4af37]" />}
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
            isSelected={isTelegram && (votes.male === candidate.id || votes.female === candidate.id)}
            isDisabled={false}
            onSelect={handleCandidateClick}
          />
        ))}
        {visibleCandidates.length === 0 && (
          <div className="col-span-full bg-[#181d2b] border border-[#d4af37]/50 rounded-lg p-12 text-center text-sm text-[#c9b896]">
            No candidates configured in code yet.
          </div>
        )}
      </div>

      {/* Compact Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#121622]/96 backdrop-blur-md border-t border-[#d4af37]/50 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.5)]">
        {!isTelegram ? (
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#e6c665]">
                Telegram Required to Vote
              </p>
              <p className="text-xs text-[#d8c8a8] truncate">
                King &amp; Queen ကြည့်ရှုခြင်းသာ ရနိုင်ပါသည်
              </p>
            </div>
            <div className="min-h-[42px] px-4 rounded-md bg-[#2a1216] border border-[#d4af37]/60 text-[#f5ebd6] font-display text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0">
              <Lock className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>View Only</span>
            </div>
          </div>
        ) : (
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveSection('Male')}
              className={`text-left min-w-0 px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                activeSection === 'Male'
                  ? 'bg-[#1b3557] border-[#d4af37]/70'
                  : 'border-transparent hover:bg-[#1b3557]/50'
              }`}
            >
              <span className="font-display text-[#c9b896] block text-[10px] font-bold uppercase tracking-wider">
                King
              </span>
              <span className="font-extrabold text-sm sm:text-base text-[#f5ebd6] tabular-nums whitespace-nowrap block">
                {selectedMale ? `No. ${selectedMale.candidateNumber}` : 'Select'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('Female')}
              className={`text-left min-w-0 px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                activeSection === 'Female'
                  ? 'bg-[#740001] border-[#d4af37]/70'
                  : 'border-transparent hover:bg-[#740001]/50'
              }`}
            >
              <span className="font-display text-[#c9b896] block text-[10px] font-bold uppercase tracking-wider">
                Queen
              </span>
              <span className="font-extrabold text-sm sm:text-base text-[#f5ebd6] tabular-nums whitespace-nowrap block">
                {selectedFemale ? `No. ${selectedFemale.candidateNumber}` : 'Select'}
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={allVotesCast && !isEventStarted}
            onClick={handleActionClick}
            className={`min-h-[46px] px-5 py-2.5 rounded-md font-display font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shrink-0 transition-all whitespace-nowrap cursor-pointer ${
              allVotesCast && !isEventStarted
                ? 'bg-[#252a38] text-[#8d8a82] border border-[#4a4f5e] cursor-not-allowed'
                : `hp-btn-shimmer hp-wax-seal hover:brightness-110 border border-[#d4af37] text-[#f7e7c4] ${
                    allVotesCast ? 'animate-lumos' : ''
                  }`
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
        )}
      </div>
    </div>
  );
};

export default Ballot;
