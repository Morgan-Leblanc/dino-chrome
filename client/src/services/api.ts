import axios, { AxiosError } from 'axios';

export const TOKEN_STORAGE_KEY = 'token';

export interface ApiError {
  message: string;
  status: number;
  details?: unknown;
}

const rawApiUrl = process.env.REACT_APP_API_URL?.trim();
const baseURL = rawApiUrl && rawApiUrl !== 'undefined' && rawApiUrl !== 'null'
  ? rawApiUrl
  : '';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
});

let unauthorizedHandler: (() => void) | null = null;

/** Called when an authenticated request gets a 401 (expired or revoked session). */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

export const getToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_STORAGE_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_STORAGE_KEY);

const extractMessage = (error: AxiosError): string => {
  const data = error.response?.data as { error?: unknown; message?: unknown } | string | undefined;

  if (typeof data === 'string' && data) return data;
  if (data && typeof data === 'object') {
    if (typeof data.error === 'string') return data.error;
    if (typeof data.message === 'string') return data.message;
  }
  return error.message;
};

export const toApiError = (error: AxiosError): ApiError => ({
  message: extractMessage(error),
  status: error.response?.status ?? 500,
  details: error.response?.data
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const apiError = toApiError(error);
    const sentToken = Boolean(error.config?.headers?.Authorization);

    if (apiError.status === 401 && sentToken) {
      clearToken();
      unauthorizedHandler?.();
    }

    return Promise.reject(apiError);
  }
);

export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' && error.message) {
    return error.message;
  }
  return fallback;
};

export default api;
