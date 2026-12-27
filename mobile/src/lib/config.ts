import Constants from 'expo-constants';

/**
 * In development, the Expo dev server passes /api on to the local API (see metro.config.js), so a phone needs no
 * setup. A release build must set EXPO_PUBLIC_API_URL to an https address.
 */
export const API_ORIGIN =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.hostUri ? `http://${Constants.expoConfig.hostUri.split('/')[0]}` : '');
