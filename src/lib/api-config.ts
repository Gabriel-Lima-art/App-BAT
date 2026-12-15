const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const API_BASE_URL = (
  configuredApiUrl || 'http://10.10.104.82:3003'
).replace(/\/+$/, '');
