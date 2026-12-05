const clean = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return undefined;
  return trimmed.replace(/\/+$/, '');
};

/** Public URL of the API. Empty string = same origin. */
export const resolveApiUrl = (env: Pick<ImportMetaEnv, 'VITE_API_URL' | 'REACT_APP_API_URL'>): string =>
  clean(env.VITE_API_URL) ?? clean(env.REACT_APP_API_URL) ?? '';

export const API_URL = resolveApiUrl(import.meta.env);
