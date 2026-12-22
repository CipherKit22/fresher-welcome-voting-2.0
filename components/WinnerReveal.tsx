import React, { useState } from 'react';
import { Crown } from 'lucide-react';
import { Candidate, EventInfoConfig } from '../types';
import { APP_LOGO_PATH, DEFAULT_EVENT_INFO } from '../constants';

interface WinnerRevealProps {
  candidates: Candidate[];
  kingId: string | null;
  queenId: string | null;
  eventInfoConfig?: EventInfoConfig;
  isAdmin?: boolean;
  isCommittee?: boolean;
  isVolunteer?: boolean;
  onOpenAdmin?: () => void;
  sessionError?: string;
}

const WinnerReveal: React.FC<WinnerRevealProps> = ({
  candidates,
  kingId,
  queenId,
  eventInfoConfig = DEFAULT_EVENT_INFO,
  isAdmin = false,
  isCommittee = false,
  isVolunteer = false,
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
      <div className="bg-[#fffefe] border-[1.5px] border-dashed border-[#343a38]/75 rounded-[26px] overflow-hidden shadow-[0_10px_28px_rgba(45,40,42,0.06)]">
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
              <div className="absolute inset-0 bg-gradient-to-t from-[#1f2421]/90 via-[#1f2421]/20 to-transparent flex flex-col justify-end p-6">
                <div className="inline-flex items-center gap-1.5 text-[#fbdce6] text-xs font-bold tracking-wide mb-1">
                  <Crown className="w-4 h-4" />
                  <span>Fresher Welcome {title}</span>
                </div>
                <h3 className="text-2xl font-bold text-white">{winner.name}</h3>
                <p className="text-sm text-white/90 mt-0.5">
                  No. {winner.candidateNumber} · {winner.major}
                </p>
              </div>
            </>
          ) : (
            <div
              className={`w-full h-full flex flex-col justify-between p-6 ${
                title === 'King' ? 'bg-[#dff0f8]/70' : 'bg-[#fbdce6]/65'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 text-[#1f2421] text-xs font-bold">
                <Crown className="w-4 h-4" />
                <span>Fresher Welcome {title}</span>
              </div>

              <div className="w-20 h-20 rounded-3xl bg-[#fffefe] border border-dashed border-[#343a38]/60 flex items-center justify-center text-[#1f2421] mx-auto shadow-2xs">
                <Crown className="w-10 h-10" />
              </div>

              <div className="bg-[#fffefe] border border-dashed border-[#343a38]/60 rounded-2xl p-4">
                {winner ? (
                  <>
                    <h3 className="text-xl font-bold text-[#1f2421]">{winner.name}</h3>
                    <p className="text-sm text-[#4a4f4d] font-medium mt-0.5">
                      No. {winner.candidateNumber} · {winner.major}
                    </p>
                  </>
                ) : (
                  <h3 className="text-lg font-bold text-[#6b706e]">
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
              className="w-20 h-24 object-contain mx-auto mb-3 animate-softFloat"
            />
          )}
          <span className="inline-block bg-white/95 border border-[#343a38]/20 rounded-full px-3.5 py-1 text-[10px] font-bold tracking-[0.13em] uppercase text-[#565b59]">
            {eventInfoConfig.winnerHeading}
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1f2421] mt-2 text-balance">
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
          <p className="text-xs text-[#4a4f4d]">
            Congratulations to our Fresher Welcome King & Queen
          </p>
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[40px] px-4 rounded-full bg-[#dae4b8] border border-[#2f3533] text-xs font-bold text-[#1f2421] hover:bg-[#cedb9f] cursor-pointer"
            >
              {isVolunteer ? 'Volunteer Console' : isCommittee ? 'Voting Results' : 'Admin Console'}
            </button>
          )}
          {sessionError && (
            <p className="text-xs text-[#4a3b0c] bg-[#fff4d6] border border-dashed border-[#8a6d1b]/60 rounded-xl px-3 py-2">
              Telegram verification note: {sessionError}
            </p>
          )}
          <p className="text-[10px] text-[#6d6866]/45 pt-2">
            CEIT 4th year Tay Zar Min Htay
          </p>
        </div>
      </div>
    </div>
  );
};

export default WinnerReveal;