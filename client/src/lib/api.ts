import axios, { type AxiosError } from 'axios';
import { API_URL } from './env';

export const TOKEN_STORAGE_KEY = 'token';

export interface ApiError {
  message: string;
  status: number;
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' }
});

let unauthorizedHandler: (() => void) | null = null;

/** Called when an authenticated request gets a 401 (expired or revoked session). */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

export const getToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_STORAGE_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_STORAGE_KEY);

const NETWORK_ERROR = 'Serveur injoignable, vérifie ta connexion';

const extractMessage = (error: AxiosError): string => {
  if (!error.response) return NETWORK_ERROR;

  const data: unknown = error.response.data;
  if (typeof data === 'string' && data) return data;
  if (data && typeof data === 'object') {
    const { error: serverError, message } = data as { error?: unknown; message?: unknown };
    if (typeof serverError === 'string' && serverError) return serverError;
    if (typeof message === 'string' && message) return message;
  }
  return error.message;
};

export const toApiError = (error: AxiosError): ApiError => ({
  message: extractMessage(error),
  status: error.response?.status ?? 0
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && !config.headers.Authorization) {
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
