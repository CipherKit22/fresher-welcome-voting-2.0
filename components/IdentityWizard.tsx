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
      {/* Selected Candidates Summary Bar */}
      <div className="bg-white/90 backdrop-blur-md border border-sky-200/80 rounded-2xl p-4 mb-5 flex items-center justify-between gap-3 shadow-xs">
        <div className="min-w-0 flex items-center gap-2.5 text-xs sm:text-sm">
          <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0 truncate">
            <span className="font-semibold text-slate-900">
              King #{selectedKing?.candidateNumber} {selectedKing?.name}
            </span>
            <span className="mx-1.5 text-sky-300">·</span>
            <span className="font-semibold text-slate-900">
              Queen #{selectedQueen?.candidateNumber} {selectedQueen?.name}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToBallot}
          className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 min-h-[38px] px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-100 cursor-pointer"
        >
          Change
        </button>
      </div>

      {/* Main Step Card */}
      <div className="bg-white/95 backdrop-blur-md border border-sky-200/80 rounded-[28px] p-5 sm:p-8 shadow-[0_14px_38px_rgba(14,116,144,0.08)]">
        {/* Progress Stepper */}
        <div className="mb-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-800 tabular-nums">
              <GraduationCap className="w-4 h-4 text-sky-600" />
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-sky-800 min-h-[36px] px-2.5 rounded-xl hover:bg-sky-50 cursor-pointer"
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
                className={`h-1.5 rounded-full transition-colors duration-200 ${
                  idx <= stepIndex ? 'bg-sky-500' : 'bg-sky-100'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Ask Year */}
        {step === 'year' && (
          <div key="step-year" className="space-y-4 animate-fadeIn">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                1. Academic Year ရွေးချယ်ပါ
              </h2>
              <p className="text-sm text-slate-600 mt-1">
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
                  className={`min-h-[48px] px-4 py-3 rounded-2xl border text-left font-semibold text-sm flex items-center justify-between transition-all active:scale-[0.985] cursor-pointer ${
                    year === y
                      ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs'
                      : 'border-sky-100 bg-sky-50/40 hover:bg-sky-50 hover:border-sky-300 text-slate-800'
                  }`}
                >
                  <span>{y}</span>
                  <ArrowRight className="w-4 h-4 text-sky-500" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Ask Major */}
        {step === 'major' && (
          <div key="step-major" className="space-y-4 animate-fadeIn">
            <div>
              <p className="text-xs font-semibold text-sky-700 mb-1">Year: {year}</p>
              <h2 className="text-xl font-bold text-slate-900">2. Major ရွေးချယ်ပါ</h2>
              <p className="text-sm text-slate-600 mt-1">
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
                  className={`min-h-[52px] px-4 py-3 rounded-2xl border text-left font-semibold text-sm flex items-center justify-between transition-all active:scale-[0.985] cursor-pointer ${
                    major === m
                      ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs'
                      : 'border-sky-100 bg-sky-50/40 hover:bg-sky-50 hover:border-sky-300 text-slate-800'
                  }`}
                >
                  <span>{m}</span>
                  <ArrowRight className="w-4 h-4 text-sky-500" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Ask Roll Number & Single Major Passcode */}
        {step === 'roll-passcode' && (
          <form key="step-roll" onSubmit={handleLookup} className="space-y-5 animate-fadeIn">
            <div>
              <p className="text-xs font-semibold text-sky-700 mb-1">
                {year} · {major}
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                3. Roll Number နှင့် Passcode ထည့်ပါ
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                သင်၏ ခုံနံပါတ်နှင့် {major} Major Passcode ကို ရိုက်ထည့်ပါ
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Roll Number (ခုံနံပါတ်)
              </label>
              <input
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 1 or 42"
                required
                className="w-full min-h-[48px] bg-white border border-sky-200 rounded-2xl px-4 py-3 text-base font-medium text-slate-900 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {major} Major Passcode
              </label>
              <div className="relative">
                <input
                  type={showPasscode ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={`Enter ${major} passcode`}
                  required
                  className="w-full min-h-[48px] bg-white border border-sky-200 rounded-2xl px-4 py-3 pr-12 text-base font-medium text-slate-900 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  className="absolute inset-y-0 right-0 px-3.5 text-slate-500 hover:text-sky-700 flex items-center cursor-pointer"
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
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-start gap-2 animate-fadeIn">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 disabled:opacity-75 text-white font-semibold text-sm rounded-2xl py-3 px-6 flex items-center justify-center gap-2 transition-all shadow-sm shadow-sky-500/20 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'Checking Student...' : 'Find My Profile'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        {/* Step 4: Show Matching Student & Confirm */}
        {step === 'confirm' && matchedStudent && (
          <div key="step-confirm" className="space-y-6 animate-fadeIn">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                4. အချက်အလက် မှန်ကန်ကြောင်း အတည်ပြုပါ
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                အောက်ပါအချက်အလက်သည် သင်ကိုယ်တိုင်ဖြစ်ကြောင်း မှန်ကန်ပါက Confirm နှိပ်ပါ
              </p>
            </div>

            <div className="bg-sky-50/75 border border-sky-100 rounded-2xl p-5 space-y-3">
              <div>
                <p className="text-xs text-sky-700 font-medium">Student Name</p>
                <p className="text-lg font-bold text-slate-900">
                  {matchedStudent.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
                <span>{matchedStudent.year}</span>
                <span aria-hidden="true">·</span>
                <span>{matchedStudent.major}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Roll {matchedStudent.rollNumber}</span>
              </div>
              <div className="pt-3 border-t border-sky-200/60 flex items-start gap-2 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-800">
                    Telegram Account:{' '}
                  </span>
                  <span>{telegramUser.telegramName}</span>
                  {telegramUser.telegramUsername && (
                    <span> ({telegramUser.telegramUsername})</span>
                  )}
                  <span className="block font-mono text-slate-500 mt-0.5">
                    Telegram ID: {telegramUser.telegramUserId}
                  </span>
                </div>
              </div>
            </div>

            {blockedFromVoting ? (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-red-600" />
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
                  <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-start gap-2">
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
                    className="sm:w-1/3 min-h-[48px] border border-sky-200 bg-white hover:bg-sky-50 text-slate-700 font-semibold text-sm rounded-2xl px-4 py-3 cursor-pointer"
                  >
                    Not Me
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleConfirmVote}
                    className="sm:w-2/3 min-h-[48px] bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 disabled:opacity-75 text-white font-semibold text-sm rounded-2xl px-6 py-3 flex items-center justify-center gap-2 shadow-sm shadow-sky-500/20 cursor-pointer"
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
