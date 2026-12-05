import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAME_MUSIC } from './assets';

const MUTED_STORAGE_KEY = 'dino:muted';

/** Browsers may refuse playback (autoplay policy): the game then goes on silently. */
const safePlay = (audio: HTMLAudioElement) => {
  try {
    audio.play()?.catch(() => {});
  } catch {
    // Old engines throw synchronously instead of rejecting.
  }
};

const readMuted = () => {
  try {
    return localStorage.getItem(MUTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

/** Background music: created on first play (the file is 5 MB), always stopped on unmount. */
export const useGameMusic = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(readMuted);
  const mutedRef = useRef(muted);

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio(GAME_MUSIC);
      audio.loop = true;
      audio.volume = 0.3;
      audio.preload = 'auto';
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const play = useCallback(() => {
    if (mutedRef.current) return;
    safePlay(getAudio());
  }, [getAudio]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  }, []);

  const toggleMuted = useCallback(
    (isPlaying: boolean) => {
      const next = !mutedRef.current;
      mutedRef.current = next;
      setMuted(next);
      try {
        localStorage.setItem(MUTED_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Private mode: the preference only lasts for this page.
      }
      if (next) audioRef.current?.pause();
      else if (isPlaying) safePlay(getAudio());
    },
    [getAudio]
  );

  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    },
    []
  );

  return useMemo(() => ({ muted, play, pause, stop, toggleMuted }), [muted, play, pause, stop, toggleMuted]);
};
