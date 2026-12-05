import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../lib/api';
import type { ScoreEntry } from './scoreService';

export type ScoresState =
  | { status: 'loading' }
  | { status: 'success'; scores: ScoreEntry[] }
  | { status: 'error'; message: string };

type Settled = { request: number } & ({ scores: ScoreEntry[] } | { message: string });

/**
 * Loads scores each time `enabled` becomes true (or on retry).
 * Answers are tagged with their request number: a late answer never overwrites a newer one.
 */
export const useScores = (fetcher: () => Promise<ScoreEntry[]>, enabled: boolean, errorMessage: string) => {
  const [request, setRequest] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);
  const [wasEnabled, setWasEnabled] = useState(enabled);

  // Each opening is a new request (state adjusted during render, no effect needed).
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (enabled) setRequest((value) => value + 1);
  }

  useEffect(() => {
    if (!enabled) return;
    let current = true;

    fetcher()
      .then((scores) => {
        if (current) setSettled({ request, scores });
      })
      .catch((error: unknown) => {
        if (current) setSettled({ request, message: getErrorMessage(error, errorMessage) });
      });

    return () => {
      current = false;
    };
  }, [enabled, fetcher, errorMessage, request]);

  const retry = useCallback(() => setRequest((value) => value + 1), []);

  let state: ScoresState = { status: 'loading' };
  if (settled?.request === request) {
    state = 'scores' in settled ? { status: 'success', scores: settled.scores } : { status: 'error', message: settled.message };
  }

  return { state, retry };
};
