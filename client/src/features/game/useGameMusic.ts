import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STEP_DURATION, createBus, createVoices, scheduleStep, type ChiptuneVoices } from './music/chiptune';

const MUTED_STORAGE_KEY = 'dino:muted';
/** The scheduler wakes up this often and queues the notes due within the look-ahead window. */
const TICK_MS = 25;
const LOOK_AHEAD = 0.12;

const readMuted = () => {
  try {
    return localStorage.getItem(MUTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

type AudioContextConstructor = typeof AudioContext;

const getAudioContextClass = (): AudioContextConstructor | undefined =>
  window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;

/** Browsers may refuse to start audio (autoplay policy): the game then goes on silently. */
const safely = (action: () => Promise<void> | undefined) => {
  try {
    action()?.catch(() => {});
  } catch {
    // Old engines throw synchronously instead of rejecting.
  }
};

interface Session {
  ctx: AudioContext;
  voices: ChiptuneVoices;
  bus: GainNode | null;
  step: number;
  nextTime: number;
  timer: ReturnType<typeof setInterval> | null;
}

/** Stops the scheduler and freezes the context clock, so `play()` resumes where it left off. */
const halt = (session: Session) => {
  if (session.timer !== null) clearInterval(session.timer);
  session.timer = null;
  safely(() => session.ctx.suspend());
};

/**
 * Background music: an original chiptune loop synthesized with the Web Audio API.
 * The AudioContext is only created on the first `play()` (after a user gesture) and closed on unmount.
 */
export const useGameMusic = () => {
  const sessionRef = useRef<Session | null>(null);
  const [muted, setMuted] = useState(readMuted);
  const mutedRef = useRef(muted);

  const getSession = useCallback(() => {
    if (sessionRef.current) return sessionRef.current;
    const AudioContextClass = getAudioContextClass();
    if (!AudioContextClass) return null;
    try {
      const ctx = new AudioContextClass();
      sessionRef.current = { ctx, voices: createVoices(ctx), bus: null, step: 0, nextTime: 0, timer: null };
    } catch {
      return null;
    }
    return sessionRef.current;
  }, []);

  const start = useCallback(() => {
    const session = getSession();
    if (!session || session.timer !== null) return;
    if (!session.bus) {
      session.bus = createBus(session.ctx);
      session.step = 0;
      session.nextTime = session.ctx.currentTime + 0.05;
    }
    const tick = () => {
      const { ctx, voices, bus } = session;
      if (!bus) return;
      // After a long suspension, never try to catch up on missed notes.
      if (session.nextTime < ctx.currentTime) session.nextTime = ctx.currentTime + 0.02;
      while (session.nextTime < ctx.currentTime + LOOK_AHEAD) {
        scheduleStep(voices, bus, session.step, session.nextTime);
        session.step += 1;
        session.nextTime += STEP_DURATION;
      }
    };
    safely(() => session.ctx.resume());
    tick();
    session.timer = setInterval(tick, TICK_MS);
  }, [getSession]);

  const play = useCallback(() => {
    if (mutedRef.current) return;
    start();
  }, [start]);

  const pause = useCallback(() => {
    const session = sessionRef.current;
    if (session) halt(session);
  }, []);

  const stop = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    halt(session);
    // Dropping the bus silences the notes already queued; the next play restarts the loop.
    session.bus?.disconnect();
    session.bus = null;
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
      if (next) pause();
      else if (isPlaying) start();
    },
    [pause, start]
  );

  useEffect(
    () => () => {
      const session = sessionRef.current;
      if (!session) return;
      if (session.timer !== null) clearInterval(session.timer);
      session.bus?.disconnect();
      safely(() => session.ctx.close());
      sessionRef.current = null;
    },
    []
  );

  return useMemo(() => ({ muted, play, pause, stop, toggleMuted }), [muted, play, pause, stop, toggleMuted]);
};
