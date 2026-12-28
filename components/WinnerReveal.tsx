import React, { useState } from 'react';
import { Crown } from 'lucide-react';
import { Candidate, EventInfoConfig } from '../types';
import { APP_LOGO_PATH, DEFAULT_EVENT_INFO } from '../constants';
import { HogwartsDivider, VintageCorners } from './HogwartsDecor';
import SortingHat3D from './SortingHat3D';

interface WinnerRevealProps {
  candidates: Candidate[];
  kingId: string | null;
  queenId: string | null;
  princeId?: string | null;
  princessId?: string | null;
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
  princeId = null,
  princessId = null,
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
  const prince = candidates.find((c) => c.id === princeId) || null;
  const princess = candidates.find((c) => c.id === princessId) || null;

  const renderWinnerCard = (
    title: 'King' | 'Queen' | 'Prince' | 'Princess',
    winner: Candidate | null
  ) => {
    const hasPhoto = Boolean(
      winner?.image &&
        winner.image.trim().length > 0 &&
        !failedImages[winner.id]
    );
    return (
      <div className="relative bg-[#181d2b] border border-[#d4af37]/80 rounded-lg overflow-hidden animate-lumos">
        <VintageCorners color="#d4af37" />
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
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e111a]/95 via-[#0e111a]/25 to-transparent flex flex-col justify-end p-6">
                <div className="inline-flex items-center gap-1.5 text-[#d4af37] text-xs font-bold tracking-wide mb-1">
                  <Crown className="w-4 h-4" />
                  <span>Fresher Welcome {title}</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#f5ebd6]">{winner.name}</h3>
                <p className="text-sm text-[#d8c8a8] mt-0.5">
                  No. {winner.candidateNumber} · {winner.major}
                </p>
              </div>
            </>
          ) : (
            <div
              className={`w-full h-full flex flex-col justify-between p-6 ${
                title === 'King' || title === 'Prince' ? 'bg-[#162033]' : 'bg-[#2a1216]'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 text-[#d4af37] text-xs font-bold">
                <Crown className="w-4 h-4" />
                <span>Fresher Welcome {title}</span>
              </div>

              <div className="w-20 h-20 rounded-3xl bg-[#f5ebd6] border border-dashed border-[#8c6723] flex items-center justify-center text-[#740001] mx-auto shadow-md">
                <Crown className="w-10 h-10" />
              </div>

              <div className="bg-[#f5ebd6] border border-dashed border-[#8c6723] rounded-2xl p-4">
                {winner ? (
                  <>
                    <h3 className="font-display text-xl font-bold text-[#2a1d12]">{winner.name}</h3>
                    <p className="text-sm text-[#59422f] font-medium mt-0.5">
                      No. {winner.candidateNumber} · {winner.major}
                    </p>
                  </>
                ) : (
                  <h3 className="text-lg font-bold text-[#59422f]">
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
              className="w-20 h-24 object-contain mx-auto mb-3 animate-softFloat drop-shadow-[0_0_14px_rgba(212,175,55,0.45)]"
            />
          )}
          <span className="inline-block bg-[#121622]/95 border border-[#d4af37]/60 rounded-sm px-4 py-1 font-display text-[10px] font-bold tracking-[0.18em] uppercase text-[#e6c665]">
            {eventInfoConfig.winnerHeading}
          </span>
          <h1 className="font-harry text-4xl sm:text-6xl text-[#f5ebd6] mt-2 text-balance drop-shadow-[0_2px_14px_rgba(212,175,55,0.4)]">
            {prince || princess
              ? 'Official Royal Winners'
              : 'Official King & Queen Winners'}
          </h1>
          <div className="mt-2">
            <HogwartsDivider dark />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          <div style={{ '--stagger': 1 } as React.CSSProperties} className="animate-staggerRise">
            {renderWinnerCard('King', king)}
          </div>
          <div style={{ '--stagger': 2 } as React.CSSProperties} className="animate-staggerRise">
            {renderWinnerCard('Queen', queen)}
          </div>
        </div>

        {(prince || princess) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            {prince && (
              <div style={{ '--stagger': 3 } as React.CSSProperties} className="animate-staggerRise">
                {renderWinnerCard('Prince', prince)}
              </div>
            )}
            {princess && (
              <div style={{ '--stagger': 4 } as React.CSSProperties} className="animate-staggerRise">
                {renderWinnerCard('Princess', princess)}
              </div>
            )}
          </div>
        )}

        {/* Separate Enchanted Sorting Hat Pedestal (Harry Potter theme only) */}
        {(!eventInfoConfig.theme || eventInfoConfig.theme === 'harry-potter') && (
          <div className="relative hp-pedestal border border-[#d4af37]/50 rounded-lg p-4 max-w-sm mx-auto">
            <VintageCorners color="#d4af37" />
            <p className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#d4af37]">
              The Sorting Hat&apos;s Verdict
            </p>
            <div className="flex justify-center">
              <SortingHat3D className="w-32 h-32" />
            </div>
          </div>
        )}

        <div className="flex flex-col items-center gap-2">
          <p className="text-sm italic text-[#d8c8a8]">
            Congratulations to our Fresher Welcome King & Queen
          </p>
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[40px] px-5 rounded-md bg-[#1a472a] border border-[#d4af37] font-display text-xs font-bold uppercase tracking-wider text-[#f5ebd6] hover:bg-[#235e37] cursor-pointer"
            >
              {isVolunteer ? 'Volunteer Console' : isCommittee ? 'Voting Results' : 'Admin Console'}
            </button>
          )}
          {sessionError && (
            <p className="text-xs text-[#f5ebd6] bg-[#2b2110] border border-dashed border-[#d4af37]/60 rounded-xl px-3 py-2">
              Telegram verification note: {sessionError}
            </p>
          )}
          <p className="text-[10px] text-[#c9b896]/45 pt-2">
            CEIT 4th year Tay Zar Min Htay
          </p>
        </div>
      </div>
    </div>
  );
};

export default WinnerReveal;