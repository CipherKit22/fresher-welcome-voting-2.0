import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Maximize2, Minimize2, Play, RotateCcw, Settings2, Users, X } from 'lucide-react';
import { Candidate, EventInfoConfig } from '../types';
import { APP_LOGO_PATH, DEFAULT_EVENT_INFO } from '../constants';
import { HogwartsDivider, MagicalBackdrop, VintageCorners } from './HogwartsDecor';
import SortingHat3D from './SortingHat3D';
import WandCast3D, { preloadWandModels } from './WandCast3D';

export type RevealTitle = 'prince' | 'princess' | 'king' | 'queen';

interface ProjectorRevealProps {
  candidates: Candidate[];
  kingId: string | null;
  queenId: string | null;
  princeId?: string | null;
  princessId?: string | null;
  eventInfoConfig?: EventInfoConfig;
  totalVotes?: number;
  onExit?: () => void;
}

type Stage = 'setup' | 'select' | 'cycling' | 'casting' | 'revealed' | 'all';

const SUSPENSE_LINES = [
  'The Great Hall awaits in silence...',
  'Every golden vote has been sealed...',
  'Who shall claim the crown tonight?',
  'Look closely at each worthy nominee...',
  'Magic hangs heavy in the air...',
];

const TITLE_META: Record<
  RevealTitle,
  { label: string; gender: 'Male' | 'Female'; bg: string; ring: string; prompt: string }
> = {
  prince: {
    label: 'Prince',
    gender: 'Male',
    bg: 'bg-[#162033]',
    ring: 'ring-[#3b6ca8]/70',
    prompt: 'Who Will Be Our Prince?',
  },
  princess: {
    label: 'Princess',
    gender: 'Female',
    bg: 'bg-[#2a1216]',
    ring: 'ring-[#9e1b1b]/70',
    prompt: 'Who Will Be Our Princess?',
  },
  king: {
    label: 'King',
    gender: 'Male',
    bg: 'bg-[#162033]',
    ring: 'ring-[#d4af37]/80',
    prompt: 'Who Will Be Our King?',
  },
  queen: {
    label: 'Queen',
    gender: 'Female',
    bg: 'bg-[#2a1216]',
    ring: 'ring-[#d4af37]/80',
    prompt: 'Who Will Be Our Queen?',
  },
};

const ProjectorReveal: React.FC<ProjectorRevealProps> = ({
  candidates,
  kingId,
  queenId,
  princeId = null,
  princessId = null,
  eventInfoConfig = DEFAULT_EVENT_INFO,
  totalVotes,
  onExit,
}) => {
  const isHarryPotter = (eventInfoConfig.theme || 'harry-potter') === 'harry-potter';
  const [stage, setStage] = useState<Stage>('setup');
  const [countdown, setCountdown] = useState(3);
  const [selectedWinners, setSelectedWinners] = useState<Record<RevealTitle, string | null>>({
    king: kingId,
    queen: queenId,
    prince: princeId,
    princess: princessId,
  });
  const [activeTitle, setActiveTitle] = useState<RevealTitle>('prince');
  const [revealedSet, setRevealedSet] = useState<Set<RevealTitle>>(new Set());
  const [cycleIndex, setCycleIndex] = useState(0);
  const [spaceCount, setSpaceCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [logoHidden, setLogoHidden] = useState(false);
  const lastSpaceRef = useRef<number>(0);

  const maleCandidates = useMemo(
    () =>
      [...candidates]
        .filter((c) => c.gender === 'Male')
        .sort((a, b) => a.candidateNumber - b.candidateNumber),
    [candidates]
  );
  const femaleCandidates = useMemo(
    () =>
      [...candidates]
        .filter((c) => c.gender === 'Female')
        .sort((a, b) => a.candidateNumber - b.candidateNumber),
    [candidates]
  );

  const winnerIdMap: Record<RevealTitle, string | null> = selectedWinners;

  const getWinner = (t: RevealTitle) =>
    candidates.find((c) => c.id === winnerIdMap[t]) || null;

  const hasAnySelectedWinner = Boolean(
    selectedWinners.prince ||
      selectedWinners.princess ||
      selectedWinners.king ||
      selectedWinners.queen
  );

  const activeMeta = TITLE_META[activeTitle];
  const activePool = useMemo(
    () => candidates.filter((c) => c.gender === activeMeta.gender),
    [candidates, activeMeta.gender]
  );
  const cyclingCandidate =
    activePool.length > 0 ? activePool[cycleIndex % activePool.length] : null;
  const prevCandidate =
    activePool.length > 1
      ? activePool[(cycleIndex - 1 + activePool.length) % activePool.length]
      : null;
  const nextCandidate =
    activePool.length > 1
      ? activePool[(cycleIndex + 1) % activePool.length]
      : null;
  const activeWinner = getWinner(activeTitle);
  const suspenseLine = SUSPENSE_LINES[cycleIndex % SUSPENSE_LINES.length];

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const colors = ['#d4af37', '#f7e28b', '#9e1b1b', '#2a623d', '#f5ebd6'];
        return {
          left: `${(i * 17 + 4) % 98}%`,
          delay: `${(i * 0.23) % 4}s`,
          duration: `${4.2 + (i % 5) * 1.1}s`,
          size: `${6 + (i % 4) * 3}px`,
          color: colors[i % colors.length],
          round: i % 3 === 0,
        };
      }),
    []
  );

  // Preload 3D wand STLs only in Harry Potter theme
  useEffect(() => {
    if (isHarryPotter) preloadWandModels();
  }, [isHarryPotter]);

  // Countdown fallback for non-Harry-Potter themes
  useEffect(() => {
    if (stage !== 'casting' || isHarryPotter) return;
    if (countdown <= 0) {
      completeReveal();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [stage, isHarryPotter, countdown]);

  // Slow, cinematic spotlight cycling across nominees (1.45s each)
  useEffect(() => {
    if (stage !== 'cycling' || activePool.length === 0) return;
    const timer = setInterval(() => {
      setCycleIndex((prev) => {
        if (activePool.length <= 1) return 0;
        return (prev + 1) % activePool.length;
      });
    }, 1450);
    return () => clearInterval(timer);
  }, [stage, activePool.length]);

  const completeReveal = () => {
    setRevealedSet((prev) => {
      const next = new Set(prev);
      next.add(activeTitle);
      return next;
    });
    setStage('revealed');
  };

  const startWandCast = () => {
    if (stage !== 'cycling') return;
    setSpaceCount(0);
    setCountdown(3);
    setStage('casting');
  };

  const handleStartTitle = (t: RevealTitle) => {
    if (!winnerIdMap[t]) return;
    setActiveTitle(t);
    setSpaceCount(0);
    setCycleIndex(0);
    setStage('cycling');
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Spacebar 3x in a row triggers 3-second countdown & reveal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
        return;
      }
      if (e.key === 'Escape' && onExit && !document.fullscreenElement) {
        onExit();
        return;
      }
      if (e.code === 'Space' && stage === 'cycling') {
        e.preventDefault();
        const now = Date.now();
        const nextCount = now - lastSpaceRef.current <= 1400 ? spaceCount + 1 : 1;
        lastSpaceRef.current = now;
        if (nextCount >= 3) {
          startWandCast();
        } else {
          setSpaceCount(nextCount);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Reset spacebar counter if idle > 1.5s
  useEffect(() => {
    if (spaceCount === 0) return;
    const t = setTimeout(() => setSpaceCount(0), 1500);
    return () => clearTimeout(t);
  }, [spaceCount]);

  const showConfetti = stage === 'revealed' || stage === 'all';

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0b0e16] text-[#f5ebd6] overflow-y-auto flex flex-col justify-between px-5 sm:px-10 py-6 ${stage === 'cycling' ? 'cursor-pointer select-none' : ''
        }`}
      onClick={() => {
        if (stage === 'cycling') {
          startWandCast();
        }
      }}
    >
      <MagicalBackdrop />

      {/* Golden Sparkle Confetti Shower */}
      {showConfetti && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none overflow-hidden z-20"
        >
          {confettiPieces.map((p, i) => (
            <span
              key={i}
              className="animate-confetti absolute -top-6"
              style={{
                left: p.left,
                width: p.size,
                height: p.round ? p.size : `calc(${p.size} * 1.8)`,
                backgroundColor: p.color,
                borderRadius: p.round ? '9999px' : '2px',
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Header */}
      <header
        className="relative z-30 flex items-center justify-between gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          {!logoHidden && (
            <img
              src={APP_LOGO_PATH}
              alt="Logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoHidden(true)}
              className="w-10 h-12 object-contain shrink-0 drop-shadow-[0_0_10px_rgba(212,175,55,0.45)]"
            />
          )}
          <div className="min-w-0">
            <h1 className="font-harry text-2xl sm:text-4xl text-[#f5ebd6] leading-none truncate">
              {eventInfoConfig.appTitle}
            </h1>
            <p className="text-xs italic text-[#d8c8a8] truncate">
              {eventInfoConfig.winnerHeading}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {typeof totalVotes === 'number' && (
            <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-md bg-[#121622]/90 border border-[#d4af37]/50 font-mono text-xs text-[#e6c665] tabular-nums">
              {totalVotes} Votes Cast
            </span>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="min-h-[38px] px-3 rounded-md bg-[#1a2032] hover:bg-[#232b42] border border-[#d4af37]/55 text-[#f5ebd6] font-display text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-[#d4af37]" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-[#d4af37]" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
          </button>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="min-h-[38px] px-3 rounded-md bg-[#2a1216] hover:bg-[#3a191f] border border-[#d4af37]/55 text-[#f5ebd6] font-display text-xs uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5 text-[#d4af37]" />
              <span className="hidden sm:inline">Close</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-30 flex-1 flex flex-col items-center justify-center max-w-6xl w-full mx-auto py-6">
        {/* STAGE -1: OPERATOR MANUAL 4-WINNER SETUP (Private before stage projection) */}
        {stage === 'setup' && (
          <div
            className="w-full max-w-2xl space-y-5 animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center space-y-1.5">
              <div className="w-full max-w-xs mx-auto mb-2">
                <HogwartsDivider dark />
              </div>
              <h2 className="font-harry text-4xl sm:text-5xl text-[#f5ebd6] drop-shadow-[0_2px_12px_rgba(212,175,55,0.4)]">
                Select Winners First
              </h2>
              <p className="text-xs sm:text-sm italic text-[#d8c8a8]">
                Choose the 4 winners manually below. On the next screen, you can reveal them one after another in any order you want.
              </p>
            </div>

            <div className="relative hp-obsidian-panel border border-[#d4af37]/60 rounded-xl p-5 sm:p-6 space-y-4">
              <VintageCorners color="#d4af37" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
                {(['prince', 'princess', 'king', 'queen'] as RevealTitle[]).map((t) => {
                  const meta = TITLE_META[t];
                  const pool = meta.gender === 'Male' ? maleCandidates : femaleCandidates;
                  return (
                    <div
                      key={t}
                      className={`rounded-lg border p-3.5 space-y-2 ${
                        meta.gender === 'Male'
                          ? 'bg-[#162033]/90 border-[#3b6ca8]/55'
                          : 'bg-[#2a1216]/90 border-[#9e1b1b]/55'
                      }`}
                    >
                      <label
                        htmlFor={`select-${t}`}
                        className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e6c665]"
                      >
                        <Crown className="w-3.5 h-3.5 text-[#d4af37]" />
                        <span>{meta.label}</span>
                      </label>
                      <select
                        id={`select-${t}`}
                        value={selectedWinners[t] || ''}
                        onChange={(e) =>
                          setSelectedWinners((prev) => ({
                            ...prev,
                            [t]: e.target.value || null,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-md bg-[#0b0e16] border border-[#d4af37]/50 px-3 py-2 text-sm text-[#f5ebd6] focus:outline-none focus:border-[#d4af37]"
                      >
                        <option value="">-- Not Selected --</option>
                        {pool.map((c) => (
                          <option key={c.id} value={c.id}>
                            No. {c.candidateNumber} · {c.name} ({c.major})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3 relative z-10">
                <button
                  type="button"
                  disabled={!hasAnySelectedWinner}
                  onClick={() => {
                    setRevealedSet(new Set());
                    setStage('select');
                  }}
                  className="hp-btn-shimmer min-h-[46px] px-7 rounded-md hp-wax-seal border border-[#d4af37] text-[#f7e7c4] font-display text-xs sm:text-sm font-bold uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4 text-[#d4af37]" />
                  <span>Ready for Stage Reveal</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 0: ADMIN SELECTION MENU */}
        {stage === 'select' && (
          <div
            className="w-full max-w-3xl space-y-6 text-center animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            {isHarryPotter && (
              <div className="flex justify-center">
                <SortingHat3D className="w-28 h-28 sm:w-32 sm:h-32" />
              </div>
            )}
            <div>
              <div className="w-full max-w-xs mx-auto mb-2">
                <HogwartsDivider dark />
              </div>
              <h2 className="font-harry text-4xl sm:text-5xl text-[#f5ebd6] drop-shadow-[0_2px_12px_rgba(212,175,55,0.4)]">
                Choose a Title to Announce
              </h2>
              <p className="text-sm italic text-[#d8c8a8] mt-1">
                Select a title to unveil the nominees under the Great Hall spotlight. Click the screen or press Spacebar 3× to wave the wand and reveal the winner.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {(['prince', 'princess', 'king', 'queen'] as RevealTitle[]).map((t) => {
                const winner = getWinner(t);
                const done = revealedSet.has(t);
                const meta = TITLE_META[t];
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={!winner}
                    onClick={() => handleStartTitle(t)}
                    className={`hp-btn-shimmer relative rounded-lg border p-5 flex flex-col items-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${done
                      ? 'bg-[#1a472a]/90 border-[#d4af37]'
                      : t === 'king' || t === 'prince'
                        ? 'bg-[#162033] hover:bg-[#1e2d48] border-[#d4af37]/70'
                        : 'bg-[#2a1216] hover:bg-[#3a1a20] border-[#d4af37]/70'
                      }`}
                  >
                    <Crown className="w-7 h-7 text-[#d4af37]" />
                    <span className="font-harry text-3xl text-[#f5ebd6] leading-none">
                      {meta.label}
                    </span>
                    <span className="font-display text-[10px] uppercase tracking-wider text-[#d4af37] inline-flex items-center gap-1">
                      <Play className="w-3 h-3" />
                      {done ? 'Replay' : winner ? 'Start' : 'Not Set'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="min-h-[42px] px-5 rounded-md bg-[#1a2032] hover:bg-[#232b42] border border-[#d4af37]/60 text-[#f5ebd6] font-display text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Edit Winners</span>
              </button>
              {revealedSet.size > 0 && (
                <button
                  type="button"
                  onClick={() => setStage('all')}
                  className="hp-btn-shimmer min-h-[42px] px-6 rounded-md hp-wax-seal border border-[#d4af37] text-[#f7e7c4] font-display text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[#d4af37]" />
                  <span>Show All Revealed Winners</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* STAGE 1: CINEMATIC GREAT HALL SPOTLIGHT GALLERY */}
        {stage === 'cycling' && (
          <div className="w-full max-w-5xl space-y-5 text-center animate-fadeIn">
            <div className="space-y-1.5">
              <p className="font-display text-xs uppercase tracking-[0.26em] text-[#d4af37]">
                Nominee {(cycleIndex % Math.max(activePool.length, 1)) + 1} of {activePool.length}
              </p>
              <p className="font-harry text-4xl sm:text-5xl text-[#f5ebd6] drop-shadow-[0_0_20px_rgba(212,175,55,0.5)]">
                {activeMeta.prompt}
              </p>
              <p
                key={`line-${cycleIndex}`}
                className="animate-inkReveal text-xs sm:text-sm italic text-[#e4d3ab]/90 min-h-[20px]"
              >
                “{suspenseLine}”
              </p>
            </div>

            {/* 3-Card Spotlight Carousel */}
            <div className="relative flex items-center justify-center gap-4 sm:gap-8 py-2">
              {/* Ambient overhead golden spotlight cone */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[360px] sm:w-[460px] h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(247,226,139,0.22)_0%,rgba(212,175,55,0.08)_42%,transparent_72%)] blur-xl"
              />

              {/* Previous Nominee (flanking left) */}
              {prevCandidate && (
                <div className="hidden md:block w-52 shrink-0 opacity-40 scale-90 -rotate-3 transition-all duration-700 rounded-lg border border-[#d4af37]/40 overflow-hidden bg-[#121622] shadow-xl">
                  <div className="relative aspect-[3/4]">
                    {prevCandidate.image && !failedImages[prevCandidate.id] ? (
                      <img
                        src={prevCandidate.image}
                        alt={prevCandidate.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((p) => ({ ...p, [prevCandidate.id]: true }))
                        }
                        className="w-full h-full object-cover grayscale-[35%]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Crown className="w-12 h-12 text-[#d4af37]/60" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e16]/90 via-transparent to-transparent flex flex-col justify-end p-3.5 text-left">
                      <span className="font-mono text-[10px] text-[#d4af37]">
                        No. {prevCandidate.candidateNumber}
                      </span>
                      <p className="font-harry text-xl text-[#f5ebd6] truncate">
                        {prevCandidate.name}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Center Spotlight Nominee */}
              <div
                className={`relative z-10 w-full max-w-[330px] sm:max-w-[370px] shrink-0 rounded-xl border-2 border-[#d4af37] overflow-hidden shadow-[0_0_52px_rgba(212,175,55,0.4)] animate-lumos ${activeMeta.bg} ring-2 ${activeMeta.ring}`}
              >
                <VintageCorners color="#d4af37" />
                <div
                  key={cyclingCandidate?.id ?? cycleIndex}
                  className="relative aspect-[3/4] animate-spotlightCard overflow-hidden"
                >
                  {/* Sweeping golden beam */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-transparent via-[#fff3c4]/30 to-transparent animate-spotlightSweep"
                  />
                  {cyclingCandidate?.image && !failedImages[cyclingCandidate.id] ? (
                    <img
                      src={cyclingCandidate.image}
                      alt={cyclingCandidate.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((p) => ({ ...p, [cyclingCandidate.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6">
                      <Crown className="w-20 h-20 text-[#d4af37] mb-3" />
                      <p className="font-harry text-4xl text-[#f5ebd6]">
                        No. {cyclingCandidate?.candidateNumber ?? '—'}
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e16]/95 via-[#0b0e16]/15 to-transparent flex flex-col justify-end p-6 text-left">
                    <span className="font-display text-xs uppercase tracking-[0.2em] text-[#d4af37]">
                      No. {cyclingCandidate?.candidateNumber ?? '—'} ·{' '}
                      {cyclingCandidate?.major || ''}
                    </span>
                    <h3 className="font-harry text-3xl sm:text-4xl text-[#f5ebd6] truncate">
                      {cyclingCandidate?.name || 'Candidate'}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Next Nominee (flanking right) */}
              {nextCandidate && (
                <div className="hidden md:block w-52 shrink-0 opacity-40 scale-90 rotate-3 transition-all duration-700 rounded-lg border border-[#d4af37]/40 overflow-hidden bg-[#121622] shadow-xl">
                  <div className="relative aspect-[3/4]">
                    {nextCandidate.image && !failedImages[nextCandidate.id] ? (
                      <img
                        src={nextCandidate.image}
                        alt={nextCandidate.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((p) => ({ ...p, [nextCandidate.id]: true }))
                        }
                        className="w-full h-full object-cover grayscale-[35%]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Crown className="w-12 h-12 text-[#d4af37]/60" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e16]/90 via-transparent to-transparent flex flex-col justify-end p-3.5 text-left">
                      <span className="font-mono text-[10px] text-[#d4af37]">
                        No. {nextCandidate.candidateNumber}
                      </span>
                      <p className="font-harry text-xl text-[#f5ebd6] truncate">
                        {nextCandidate.name}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Nominee progress dots + subtle trigger hint */}
            <div className="space-y-2.5 pt-1">
              {activePool.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-md mx-auto">
                  {activePool.map((c, idx) => {
                    const isCurrent = idx === cycleIndex % activePool.length;
                    return (
                      <span
                        key={c.id}
                        className={`h-1.5 rounded-full transition-all duration-500 ${
                          isCurrent
                            ? 'w-7 bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.85)]'
                            : 'w-1.5 bg-[#d4af37]/30'
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-center gap-2 pt-0.5">
                {[1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`w-2.5 h-2.5 rounded-full border border-[#d4af37] transition-all duration-150 ${
                      spaceCount >= dot
                        ? 'bg-[#d4af37] scale-125 shadow-[0_0_10px_rgba(212,175,55,0.9)]'
                        : 'bg-transparent opacity-40'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs italic text-[#c9b896]/70">
                Tap anywhere or press Spacebar 3× to wave the wand &amp; reveal
              </p>
            </div>
          </div>
        )}

        {/* STAGE 2: 3D WAND WAVE (Harry Potter) OR CLEAN 3-2-1 COUNTDOWN (Other Themes) */}
        {stage === 'casting' &&
          (isHarryPotter ? (
            <WandCast3D
              titleLabel={activeMeta.label}
              durationMs={6500}
              onComplete={completeReveal}
            />
          ) : (
            <div className="relative flex flex-col items-center justify-center text-center space-y-4">
              <p className="font-display text-sm sm:text-base uppercase tracking-[0.28em] text-[#d4af37]">
                Revealing Our {activeMeta.label}...
              </p>
              <div className="relative flex items-center justify-center">
                <span
                  key={`ring-${countdown}`}
                  className="animate-ringExpand absolute w-40 h-40 sm:w-56 sm:h-56 rounded-full border-2 border-[#d4af37]"
                />
                <span
                  key={countdown}
                  className="animate-popIn relative font-harry text-[120px] sm:text-[180px] leading-none text-[#f5ebd6]"
                >
                  {countdown > 0 ? countdown : ''}
                </span>
              </div>
            </div>
          ))}

        {/* STAGE 3: SINGLE WINNER REVEAL */}
        {stage === 'revealed' && activeWinner && (
          <>
            <div
              className="relative z-30 w-full max-w-lg space-y-5 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="animate-winnerGrandReveal">
                <div className="flex justify-center mb-1">
                  <Crown className="w-10 h-10 text-[#d4af37] animate-crownDrop drop-shadow-[0_0_16px_rgba(212,175,55,0.85)]" />
                </div>
                <div className="w-full max-w-xs mx-auto mb-2">
                  <HogwartsDivider dark />
                </div>
                <p className="font-display text-xs uppercase tracking-[0.26em] text-[#d4af37]">
                  Official Fresher Welcome
                </p>
                <h2 className="font-harry text-5xl sm:text-6xl text-[#f5ebd6] drop-shadow-[0_0_24px_rgba(212,175,55,0.55)]">
                  {activeMeta.label}
                </h2>
              </div>

              <div
                className={`relative mx-auto w-full max-w-[380px] rounded-lg border-2 border-[#d4af37] overflow-hidden shadow-[0_0_48px_rgba(212,175,55,0.42)] ring-2 animate-winnerGrandReveal ${activeMeta.ring} ${activeMeta.bg}`}
              >
              <VintageCorners color="#d4af37" />
              <div className="relative aspect-[3/4]">
                {activeWinner.image && !failedImages[activeWinner.id] ? (
                  <img
                    src={activeWinner.image}
                    alt={activeWinner.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((p) => ({ ...p, [activeWinner.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8">
                    <Crown className="w-20 h-20 text-[#d4af37] mb-3" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e16]/95 via-[#0b0e16]/20 to-transparent flex flex-col justify-end p-6 sm:p-8 text-left">
                  <span className="inline-flex items-center gap-1.5 text-[#d4af37] font-display text-xs font-bold uppercase tracking-[0.2em] mb-1">
                    <Crown className="w-4 h-4" />
                    <span>{activeMeta.label}</span>
                  </span>
                  <h3 className="font-harry text-4xl sm:text-5xl text-[#f5ebd6] leading-tight">
                    {activeWinner.name}
                  </h3>
                  <p className="text-base sm:text-lg text-[#e4d3ab] font-medium mt-1">
                    No. {activeWinner.candidateNumber} · {activeWinner.major}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStage('select')}
                className="min-h-[42px] px-5 rounded-md bg-[#1a2032] hover:bg-[#232b42] border border-[#d4af37]/60 text-[#f5ebd6] font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Choose Next Title
              </button>
              <button
                type="button"
                onClick={() => setStage('all')}
                className="hp-btn-shimmer min-h-[42px] px-5 rounded-md hp-wax-seal border border-[#d4af37] text-[#f7e7c4] font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Show All Winners
              </button>
            </div>
          </div>
          </>
        )}

        {/* STAGE 4: ALL REVEALED WINNERS */}
        {stage === 'all' && (
          <div
            className="w-full space-y-6 text-center animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="w-full max-w-xs mx-auto mb-2">
                <HogwartsDivider dark />
              </div>
              <h2 className="font-harry text-4xl sm:text-6xl text-[#f5ebd6] drop-shadow-[0_0_24px_rgba(212,175,55,0.5)]">
                Congratulations
              </h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {(['king', 'queen', 'prince', 'princess'] as RevealTitle[]).map((t) => {
                const w = getWinner(t);
                if (!w) return null;
                const meta = TITLE_META[t];
                return (
                  <div
                    key={t}
                    className={`relative rounded-lg border-2 border-[#d4af37] overflow-hidden shadow-[0_0_28px_rgba(212,175,55,0.25)] ${meta.bg}`}
                  >
                    <VintageCorners color="#d4af37" />
                    <div className="relative aspect-[3/4]">
                      {w.image && !failedImages[w.id] ? (
                        <img
                          src={w.image}
                          alt={w.name}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedImages((p) => ({ ...p, [w.id]: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Crown className="w-14 h-14 text-[#d4af37]" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e16]/95 via-transparent to-transparent flex flex-col justify-end p-4 text-left">
                        <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#d4af37]">
                          {meta.label}
                        </span>
                        <h3 className="font-harry text-2xl sm:text-3xl text-[#f5ebd6] leading-tight truncate">
                          {w.name}
                        </h3>
                        <p className="text-xs text-[#e4d3ab] truncate">
                          No. {w.candidateNumber} · {w.major}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStage('select')}
                className="min-h-[42px] px-5 rounded-md bg-[#1a2032] hover:bg-[#232b42] border border-[#d4af37]/60 text-[#f5ebd6] font-display text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Back to Selector</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Footer when not cycling */}
      <footer
        className="relative z-30 text-center text-[11px] font-display uppercase tracking-widest text-[#c9b896]/50"
        onClick={(e) => e.stopPropagation()}
      >
        {stage === 'cycling'
          ? 'Tap screen or press Spacebar 3 times'
          : eventInfoConfig.footerText}
      </footer>
    </div>
  );
};

export default ProjectorReveal;

