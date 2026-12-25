import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const BackgroundMusic: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.35;

    const tryPlay = () => {
      if (audio.muted) return;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          cleanup();
        })
        .catch(() => {
          setIsPlaying(false);
        });
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', tryPlay);
      window.removeEventListener('keydown', tryPlay);
    };

    tryPlay();
    window.addEventListener('pointerdown', tryPlay, { passive: true });
    window.addEventListener('keydown', tryPlay, { passive: true });

    return cleanup;
  }, []);

  const toggleSound = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isPlaying || muted) {
      audio.muted = false;
      setMuted(false);
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      audio.muted = true;
      setMuted(true);
    }
  };

  const active = isPlaying && !muted;

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/hedwigs-theme.mp3"
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <button
        type="button"
        onClick={toggleSound}
        aria-label={active ? 'Mute background music' : 'Play background music'}
        title={active ? 'Mute Music' : 'Play Music'}
        className={`fixed bottom-20 left-3.5 sm:bottom-5 sm:left-5 z-50 w-10 h-10 rounded-full border border-[#d4af37]/70 flex items-center justify-center shadow-lg transition-all cursor-pointer ${
          active
            ? 'bg-[#740001]/90 text-[#f5ebd6] animate-lumos'
            : 'bg-[#121622]/90 text-[#c9b896] hover:bg-[#1a2032]'
        }`}
      >
        {active ? (
          <Volume2 className="w-4 h-4 text-[#d4af37]" />
        ) : (
          <VolumeX className="w-4 h-4" />
        )}
      </button>
    </>
  );
};

export default BackgroundMusic;
