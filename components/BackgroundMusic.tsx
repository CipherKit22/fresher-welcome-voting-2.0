import React, { useEffect, useRef } from 'react';

const BackgroundMusic: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.35;

    const cleanup = () => {
      window.removeEventListener('pointerdown', tryPlay);
      window.removeEventListener('keydown', tryPlay);
    };

    const tryPlay = () => {
      audio
        .play()
        .then(cleanup)
        .catch(() => {
          // Will retry on next user gesture if browser blocks autoplay
        });
    };

    tryPlay();
    window.addEventListener('pointerdown', tryPlay, { passive: true });
    window.addEventListener('keydown', tryPlay, { passive: true });

    return cleanup;
  }, []);

  return (
    <audio
      ref={audioRef}
      src="/audio/hedwigs-theme.mp3"
      loop
      preload="auto"
      autoPlay
    />
  );
};

export default BackgroundMusic;
