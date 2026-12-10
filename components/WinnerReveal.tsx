import React, { useState } from 'react';
import { Crown, User } from 'lucide-react';
import { Candidate } from '../types';

interface WinnerRevealProps {
  candidates: Candidate[];
  kingId: string | null;
  queenId: string | null;
  onAdminLogin: () => void;
}

const WinnerReveal: React.FC<WinnerRevealProps> = ({
  candidates,
  kingId,
  queenId,
  onAdminLogin,
}) => {
  const [tapCount, setTapCount] = useState(0);

  const handleLogoClick = () => {
    const next = tapCount + 1;
    setTapCount(next);
    if (next >= 5) {
      setTapCount(0);
      onAdminLogin();
    } else {
      setTimeout(() => setTapCount(0), 2000);
    }
  };

  const king = candidates.find((c) => c.id === kingId) || null;
  const queen = candidates.find((c) => c.id === queenId) || null;

  const renderWinnerCard = (title: 'King' | 'Queen', winner: Candidate | null) => (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
      <div className="relative aspect-[3/4] bg-slate-800">
        {winner?.image ? (
          <img
            src={winner.image}
            alt={`${winner.name} - ${title}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
            <User className="w-12 h-12 mb-2" />
            <span className="text-sm">{title} Not Selected</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent flex flex-col justify-end p-6">
          <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-semibold tracking-wide mb-1">
            <Crown className="w-4 h-4" />
            <span>Fresher Welcome {title}</span>
          </div>
          {winner ? (
            <>
              <h3 className="text-2xl font-bold text-white">{winner.name}</h3>
              <p className="text-sm text-slate-300 mt-0.5">
                #{winner.candidateNumber} · {winner.major}
              </p>
            </>
          ) : (
            <h3 className="text-xl font-bold text-slate-400">Pending Announcement</h3>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white px-4 py-10 flex flex-col items-center justify-center animate-fadeIn">
      <div className="max-w-4xl w-full space-y-8 text-center">
        <div>
          <button
            type="button"
            onClick={handleLogoClick}
            className="inline-block rounded-2xl overflow-hidden border border-white/15 mb-4 cursor-pointer active:scale-95 transition-transform"
            aria-label="TU Hmawbi Crest"
          >
            <img
              src="/src/assets/images/university_crest_1796904567328.jpg"
              alt="TU Hmawbi Crest"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-cover bg-white"
            />
          </button>
          <p className="text-xs font-semibold text-amber-300 tracking-wide">
            TU Hmawbi Fresher Welcome Ceremony
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1 text-balance">
            Official King & Queen Winners
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          {renderWinnerCard('King', king)}
          {renderWinnerCard('Queen', queen)}
        </div>

        <p className="text-xs text-slate-400">
          Congratulations to our Fresher Welcome King & Queen
        </p>
      </div>
    </div>
  );
};

export default WinnerReveal;