import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { unwrap, type ApiEnvelope } from './types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8081';

export const TOKEN_KEY = 'tomato-live.token';
export const USER_KEY = 'tomato-live.user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser<T>(): T | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function storeSession(token: string, user: unknown): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user ?? null));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function extractMessage(error: AxiosError): string {
  const data = error.response?.data as { message?: string; error?: string } | undefined;
  return (
    data?.message ??
    data?.error ??
    (error.response ? `Request failed (${error.response.status})` : 'Cannot reach the server')
  );
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      clearSession();
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth/login?expired=1';
      }
      return Promise.reject(new ApiError('Your session has expired. Please sign in again.', 401));
    }
    return Promise.reject(new ApiError(extractMessage(error), error.response?.status));
  }
);

/** GET returning the unwrapped envelope payload. */
export async function apiGet<T>(url: string): Promise<T> {
  const response = await apiClient.get<ApiEnvelope<T> | T>(url);
  return unwrap<T>(response.data);
}

/** POST returning the unwrapped envelope payload. */
export async function apiPost<T>(url: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
  const response = await apiClient.post<ApiEnvelope<T> | T>(url, body ?? {}, { headers });
  return unwrap<T>(response.data);
}

export const API_BASE_URL = BASE_URL;
