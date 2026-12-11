import React, { useState } from 'react';
import { Crown } from 'lucide-react';
import { Candidate } from '../types';
import { APP_LOGO_PATH } from '../constants';

interface WinnerRevealProps {
  candidates: Candidate[];
  kingId: string | null;
  queenId: string | null;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  sessionError?: string;
}

const WinnerReveal: React.FC<WinnerRevealProps> = ({
  candidates,
  kingId,
  queenId,
  isAdmin = false,
  onOpenAdmin,
  sessionError,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [logoHidden, setLogoHidden] = useState(false);

  const king = candidates.find((c) => c.id === kingId) || null;
  const queen = candidates.find((c) => c.id === queenId) || null;

  const renderWinnerCard = (title: 'King' | 'Queen', winner: Candidate | null) => {
    const hasPhoto = Boolean(
      winner?.image &&
        winner.image.trim().length > 0 &&
        !failedImages[winner.id]
    );
    return (
      <div className="bg-white/95 border border-sky-200/80 rounded-[28px] overflow-hidden shadow-[0_14px_34px_rgba(14,116,144,0.1)]">
        <div className="relative aspect-[3/4]">
          {hasPhoto && winner ? (
            <>
              <img
                src={winner.image}
                alt={`${winner.name} - ${title}`}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [winner.id]: true }))
                }
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/20 to-transparent flex flex-col justify-end p-6">
                <div className="inline-flex items-center gap-1.5 text-sky-200 text-xs font-semibold tracking-wide mb-1">
                  <Crown className="w-4 h-4" />
                  <span>Fresher Welcome {title}</span>
                </div>
                <h3 className="text-2xl font-bold text-white">{winner.name}</h3>
                <p className="text-sm text-sky-100 mt-0.5">
                  No. {winner.candidateNumber} · {winner.major}
                </p>
              </div>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-sky-50 via-sky-100/70 to-blue-100/80 flex flex-col justify-between p-6">
              <div className="inline-flex items-center gap-1.5 text-sky-700 text-xs font-semibold">
                <Crown className="w-4 h-4" />
                <span>Fresher Welcome {title}</span>
              </div>

              <div className="w-20 h-20 rounded-3xl bg-white border border-sky-200 flex items-center justify-center text-sky-600 mx-auto shadow-xs">
                <Crown className="w-10 h-10" />
              </div>

              <div className="bg-white/95 border border-sky-100 rounded-2xl p-4">
                {winner ? (
                  <>
                    <h3 className="text-xl font-bold text-slate-900">{winner.name}</h3>
                    <p className="text-sm text-sky-700 font-medium mt-0.5">
                      No. {winner.candidateNumber} · {winner.major}
                    </p>
                  </>
                ) : (
                  <h3 className="text-lg font-bold text-slate-400">
                    Pending Announcement
                  </h3>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen px-4 py-10 flex flex-col items-center justify-center animate-fadeIn">
      <div className="max-w-4xl w-full space-y-8 text-center">
        <div>
          {!logoHidden && (
            <img
              src={APP_LOGO_PATH}
              alt="TU Hmawbi Logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoHidden(true)}
              className="w-20 h-24 object-contain mx-auto mb-3 drop-shadow-xs animate-softFloat"
            />
          )}
          <p className="text-xs font-semibold text-sky-700 tracking-wide">
            TU Hmawbi Fresher Welcome Ceremony
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mt-1 text-balance">
            Official King & Queen Winners
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          <div style={{ '--stagger': 1 } as React.CSSProperties} className="animate-staggerRise">
            {renderWinnerCard('King', king)}
          </div>
          <div style={{ '--stagger': 3 } as React.CSSProperties} className="animate-staggerRise">
            {renderWinnerCard('Queen', queen)}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <p className="text-xs text-slate-500">
            Congratulations to our Fresher Welcome King & Queen
          </p>
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[40px] px-4 text-xs font-semibold text-sky-700 hover:text-sky-900 underline-offset-4 hover:underline cursor-pointer"
            >
              Admin Console
            </button>
          )}
          {sessionError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Telegram verification failed: {sessionError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default WinnerReveal;