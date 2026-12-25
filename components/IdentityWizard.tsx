import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Candidate, Major, StudentInfo, TelegramUserInfo, Votes, Year } from '../types';
import { STUDENT_MAJORS, STUDENT_YEARS } from '../constants';
import {
  lookupStudentForVote,
  submitStudentVote,
  SubmitVoteReceipt,
} from '../services/apiService';
import { VintageCorners } from './HogwartsDecor';

interface IdentityWizardProps {
  votes: Votes;
  candidates: Candidate[];
  telegramUser: TelegramUserInfo;
  onBackToBallot: () => void;
  onVoteSuccess: (receipt: SubmitVoteReceipt) => void;
}

type WizardStep = 'year' | 'major' | 'roll-passcode' | 'confirm';

const IdentityWizard: React.FC<IdentityWizardProps> = ({
  votes,
  candidates,
  telegramUser,
  onBackToBallot,
  onVoteSuccess,
}) => {
  const [step, setStep] = useState<WizardStep>('year');
  const [year, setYear] = useState<Year | ''>('');
  const [major, setMajor] = useState<Major | ''>(Major.CEIT);
  const [rollNumber, setRollNumber] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [matchedStudent, setMatchedStudent] = useState<StudentInfo | null>(null);
  const [telegramAlreadyVoted, setTelegramAlreadyVoted] = useState(false);
  const [alreadyVotedMsg, setAlreadyVotedMsg] = useState('');

  const selectedKing = candidates.find((c) => c.id === votes.male);
  const selectedQueen = candidates.find((c) => c.id === votes.female);

  const stepIndex =
    step === 'year' ? 1 : step === 'major' ? 2 : step === 'roll-passcode' ? 3 : 4;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!year || !major || !rollNumber.trim() || !passcode.trim()) {
      setError('Roll Number နှင့် Major Passcode ကို ပြည့်စုံစွာ ထည့်သွင်းပါ။');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await lookupStudentForVote({
        year,
        major,
        rollNumber: rollNumber.trim(),
        passcode: passcode.trim(),
      });
      setMatchedStudent(res.student);
      setTelegramAlreadyVoted(res.telegramAlreadyVoted);
      setAlreadyVotedMsg(res.alreadyVotedMessage);
      setStep('confirm');
    } catch (err: any) {
      setError(err?.message || 'Student verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmVote = async () => {
    if (!matchedStudent || !year || !major || !votes.male || !votes.female) return;
    if (matchedStudent.hasVoted || telegramAlreadyVoted) return;

    setError('');
    setLoading(true);
    try {
      const res = await submitStudentVote({
        studentId: matchedStudent.id,
        year,
        major,
        rollNumber: matchedStudent.rollNumber,
        passcode: passcode.trim(),
        kingId: votes.male,
        queenId: votes.female,
      });
      onVoteSuccess(res.receipt);
    } catch (err: any) {
      if (err?.code === 'TELEGRAM_ALREADY_VOTED' || err?.code === 'STUDENT_ALREADY_VOTED') {
        setTelegramAlreadyVoted(true);
        setAlreadyVotedMsg(err.message);
      }
      setError(err?.message || 'Failed to record vote.');
    } finally {
      setLoading(false);
    }
  };

  const blockedFromVoting = Boolean(matchedStudent?.hasVoted || telegramAlreadyVoted);

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-6 animate-fadeIn">
      {/* Selected Candidates Summary Bar (Hogwarts Midnight & Gold) */}
      <div className="hp-obsidian-panel border border-[#d4af37]/60 rounded-lg p-4 mb-5 flex items-center justify-between gap-3 shadow-md">
        <div className="min-w-0 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-[#f5ebd6] border border-[#8c6723] flex items-center justify-center text-[#740001] shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-sm bg-[#1b3557] border border-[#d4af37]/70 font-display text-xs sm:text-sm font-bold text-[#f5ebd6] tabular-nums whitespace-nowrap">
              King No. {selectedKing?.candidateNumber ?? '—'}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-sm bg-[#740001] border border-[#d4af37]/70 font-display text-xs sm:text-sm font-bold text-[#f5ebd6] tabular-nums whitespace-nowrap">
              Queen No. {selectedQueen?.candidateNumber ?? '—'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToBallot}
          className="font-display text-xs font-bold uppercase tracking-wider text-[#2a1d12] whitespace-nowrap shrink-0 min-h-[36px] px-3.5 rounded-md bg-[#f5ebd6] hover:bg-[#ead9b6] border border-[#8c6723] cursor-pointer transition-colors"
        >
          Change
        </button>
      </div>

      {/* Main Step Card (Aged Parchment Decree) */}
      <div className="relative hp-parchment border border-[#8c6723] rounded-lg p-5 sm:p-8 text-[#2a1d12]">
        <VintageCorners />
        {/* Progress Stepper */}
        <div className="mb-6 space-y-3 relative z-10">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-display text-xs font-bold text-[#2a1d12] uppercase tracking-wider tabular-nums">
              <GraduationCap className="w-4 h-4 text-[#740001]" />
              <span>Step {stepIndex} of 4 · Student Verification</span>
            </div>
            {step !== 'year' && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  if (step === 'major') setStep('year');
                  else if (step === 'roll-passcode') setStep('major');
                  else if (step === 'confirm') setStep('roll-passcode');
                }}
                className="inline-flex items-center gap-1 font-display text-xs font-bold uppercase tracking-wider text-[#463526] hover:text-[#2a1d12] min-h-[34px] px-3 rounded-md border border-[#8c6723]/55 hover:bg-[#ead9b6] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`h-2 rounded-xs border transition-colors duration-200 ${
                  idx <= stepIndex
                    ? 'bg-[#740001] border-[#8c6723]'
                    : 'bg-[#e7d8ba] border-[#8c6723]/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Ask Year */}
        {step === 'year' && (
          <div key="step-year" className="space-y-4 animate-spellReveal">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2a1d12]">
                1. Academic Year ရွေးချယ်ပါ
              </h2>
              <p className="text-sm text-[#59422f] mt-1">
                သင်တက်ရောက်နေသော အတန်း (Year) ကို ရွေးချယ်ပါ
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STUDENT_YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setYear(y);
                    setError('');
                    setStep('major');
                  }}
                  className={`min-h-[48px] px-4 py-3 rounded-2xl border-[1.5px] text-left font-bold text-sm flex items-center justify-between transition-all active:scale-[0.985] cursor-pointer ${
                    year === y
                      ? 'border-[#8c6723] bg-[#1b3557] text-[#f5ebd6]'
                      : 'border-dashed border-[#8c6723]/60 bg-[#efe2c6] hover:bg-[#e4d3af] hover:border-[#8c6723] text-[#2a1d12]'
                  }`}
                >
                  <span>{y}</span>
                  <ArrowRight className="w-4 h-4 text-[#740001]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Ask Major */}
        {step === 'major' && (
          <div key="step-major" className="space-y-4 animate-spellReveal">
            <div>
              <p className="text-xs font-bold text-[#740001] mb-1">Year: {year}</p>
              <h2 className="font-display text-xl font-bold text-[#2a1d12]">2. Major ရွေးချယ်ပါ</h2>
              <p className="text-sm text-[#59422f] mt-1">
                သင်၏ အဓိကဘာသာရပ် (Major) ကို ရွေးချယ်ပါ
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {STUDENT_MAJORS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMajor(m);
                    setError('');
                    setStep('roll-passcode');
                  }}
                  className={`min-h-[52px] px-4 py-3 rounded-2xl border-[1.5px] text-left font-bold text-sm flex items-center justify-between transition-all active:scale-[0.985] cursor-pointer ${
                    major === m
                      ? 'border-[#8c6723] bg-[#1a472a] text-[#f5ebd6]'
                      : 'border-dashed border-[#8c6723]/60 bg-[#efe2c6] hover:bg-[#e4d3af] hover:border-[#8c6723] text-[#2a1d12]'
                  }`}
                >
                  <span>{m}</span>
                  <ArrowRight className="w-4 h-4 text-[#740001]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Ask Roll Number & Single Major Passcode */}
        {step === 'roll-passcode' && (
          <form key="step-roll" onSubmit={handleLookup} className="space-y-5 animate-spellReveal">
            <div>
              <p className="text-xs font-bold text-[#740001] mb-1">
                {year} · {major}
              </p>
              <h2 className="font-display text-xl font-bold text-[#2a1d12]">
                3. Roll Number နှင့် Passcode ထည့်ပါ
              </h2>
              <p className="text-sm text-[#59422f] mt-1">
                သင်၏ ခုံနံပါတ်နှင့် {major} Major Passcode ကို ရိုက်ထည့်ပါ
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#463526] mb-1.5">
                Roll Number (ခုံနံပါတ်)
              </label>
              <input
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 1 or 42"
                required
                className="w-full min-h-[48px] bg-[#faf4e6] border border-[#8c6723]/75 rounded-md px-4 py-3 text-base font-medium text-[#2a1d12] focus:outline-none focus:border-[#740001] focus:ring-2 focus:ring-[#d4af37]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#463526] mb-1.5">
                {major} Major Passcode
              </label>
              <div className="relative">
                <input
                  type={showPasscode ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={`Enter ${major} passcode`}
                  required
                  className="w-full min-h-[48px] bg-[#faf4e6] border border-[#8c6723]/75 rounded-md px-4 py-3 pr-12 text-base font-medium text-[#2a1d12] focus:outline-none focus:border-[#740001] focus:ring-2 focus:ring-[#d4af37]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  className="absolute inset-y-0 right-1 px-3.5 text-[#59422f] hover:text-[#2a1d12] flex items-center cursor-pointer"
                  aria-label="Toggle passcode visibility"
                >
                  {showPasscode ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-[#f4d8d8] border border-dashed border-[#740001]/70 text-[#660b0b] text-sm font-medium flex items-start gap-2 animate-fadeIn">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="hp-btn-shimmer w-full min-h-[48px] hp-wax-seal hover:brightness-110 disabled:opacity-75 border border-[#d4af37] text-[#f7e7c4] font-display font-bold text-xs sm:text-sm uppercase tracking-wider rounded-md py-3 px-6 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'Checking Student...' : 'Find My Profile'}</span>
              {!loading && <ArrowRight className="w-4 h-4 text-[#d4af37]" />}
            </button>
          </form>
        )}

        {/* Step 4: Show Matching Student & Confirm */}
        {step === 'confirm' && matchedStudent && (
          <div key="step-confirm" className="space-y-6 animate-spellReveal">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2a1d12]">
                4. အချက်အလက် မှန်ကန်ကြောင်း အတည်ပြုပါ
              </h2>
              <p className="text-sm text-[#59422f] mt-1">
                အောက်ပါအချက်အလက်သည် သင်ကိုယ်တိုင်ဖြစ်ကြောင်း မှန်ကန်ပါက Confirm နှိပ်ပါ
              </p>
            </div>

            <div className="bg-[#efe2c6] border-[1.5px] border-dashed border-[#8c6723] rounded-[20px] p-5 space-y-3">
              <div>
                <p className="text-xs text-[#740001] font-bold uppercase tracking-wide">
                  Student Name
                </p>
                <p className="text-lg font-bold text-[#2a1d12]">
                  {matchedStudent.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#463526] font-medium">
                <span>{matchedStudent.year}</span>
                <span aria-hidden="true">·</span>
                <span>{matchedStudent.major}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Roll {matchedStudent.rollNumber}</span>
              </div>
              <div className="pt-3 border-t border-dashed border-[#8c6723]/40 flex items-start gap-2 text-xs text-[#463526]">
                <ShieldCheck className="w-4 h-4 text-[#1a472a] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#2a1d12]">
                    Telegram Account:{' '}
                  </span>
                  <span>{telegramUser.telegramName}</span>
                  {telegramUser.telegramUsername && (
                    <span> ({telegramUser.telegramUsername})</span>
                  )}
                  <span className="block font-mono text-[#59422f] mt-0.5">
                    Telegram ID: {telegramUser.telegramUserId}
                  </span>
                </div>
              </div>
            </div>

            {blockedFromVoting ? (
              <div className="p-4 rounded-[20px] bg-[#f4d8d8] border-[1.5px] border-dashed border-[#740001]/70 text-[#660b0b] space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>ပေးပြီးပါပြီ · Already Voted</span>
                </div>
                <p className="text-sm leading-relaxed">
                  {telegramAlreadyVoted
                    ? alreadyVotedMsg ||
                      'ဤ Telegram Account ဖြင့် Vote ပေးပြီးသားဖြစ်ပါသည်။ ထပ်မံမဲပေးခွင့်မရှိပါ။'
                    : 'ဤကျောင်းသား (Year/Major/Roll) သည် Vote ပေးပြီးသားဖြစ်ပါသည်။ ထပ်မံမဲပေးခွင့်မရှိပါ။'}
                </p>
              </div>
            ) : (
              <>
                {error && (
                  <div className="p-3.5 rounded-2xl bg-[#f4d8d8] border border-dashed border-[#740001]/70 text-[#660b0b] text-sm font-medium flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setMatchedStudent(null);
                      setStep('year');
                    }}
                    className="sm:w-1/3 min-h-[48px] border border-[#8c6723] bg-[#faf4e6] hover:bg-[#ead9b6] text-[#2a1d12] font-display font-bold text-xs uppercase tracking-wider rounded-md px-4 py-3 cursor-pointer transition-colors"
                  >
                    Not Me
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleConfirmVote}
                    className="hp-btn-shimmer animate-lumos sm:w-2/3 min-h-[48px] bg-[#1a472a] hover:bg-[#235e37] disabled:opacity-75 border border-[#d4af37] text-[#f5ebd6] font-display font-bold text-xs sm:text-sm uppercase tracking-wider rounded-md px-6 py-3 flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(26,71,42,0.3)] cursor-pointer transition-all"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>
                      {loading ? 'Submitting Vote...' : 'Confirm & Submit Vote'}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default IdentityWizard;
