import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { API_BASE_URL } from '@/lib/api-config';

const TOKEN_KEY = 'bat_token';
let cachedToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export async function clearAuthSession() {
  await setAuthToken(null);
  onUnauthorized?.();
}

function normalizeToken(token: string): string {
  return token.replace(/^Bearer\s+/i, '').trim();
}

export async function setAuthToken(token: string | null) {
  if (token) {
    const cleanToken = normalizeToken(token);
    cachedToken = cleanToken;
    if (Platform.OS === 'web') {
      localStorage.setItem(TOKEN_KEY, cleanToken);
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, cleanToken);
    }
  } else {
    cachedToken = null;
    if (Platform.OS === 'web') {
      localStorage.removeItem(TOKEN_KEY);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  }
}

export async function getAuthToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;

  const stored =
    Platform.OS === 'web'
      ? localStorage.getItem(TOKEN_KEY)
      : await SecureStore.getItemAsync(TOKEN_KEY);

  cachedToken = stored ? normalizeToken(stored) : null;
  return cachedToken;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await clearAuthSession();
    }
    return Promise.reject(error);
  }
);