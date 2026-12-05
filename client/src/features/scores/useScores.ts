import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../lib/api';

export type ScoresState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

type Settled<T> = { request: number } & ({ data: T } | { message: string });

/**
 * Loads scores each time `enabled` becomes true (or on retry).
 * Answers are tagged with their request number: a late answer never overwrites a newer one.
 */
export const useScores = <T>(fetcher: () => Promise<T>, enabled: boolean, errorMessage: string) => {
  const [request, setRequest] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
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
      .then((data) => {
        if (current) setSettled({ request, data });
      })
      .catch((error: unknown) => {
        if (current) setSettled({ request, message: getErrorMessage(error, errorMessage) });
      });

    return () => {
      current = false;
    };
  }, [enabled, fetcher, errorMessage, request]);

  const retry = useCallback(() => setRequest((value) => value + 1), []);

  let state: ScoresState<T> = { status: 'loading' };
  if (settled?.request === request) {
    state = 'data' in settled ? { status: 'success', data: settled.data } : { status: 'error', message: settled.message };
  }

  return { state, retry };
};
