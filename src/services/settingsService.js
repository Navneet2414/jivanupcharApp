import * as SecureStore from 'expo-secure-store';

const APPEARANCE_KEY = 'jivanupchar.appearance';
const LANGUAGE_KEY = 'jivanupchar.language';

export async function getAppearancePreference() {
  const stored = await SecureStore.getItemAsync(APPEARANCE_KEY);
  return ['light', 'dark', 'system'].includes(stored) ? stored : 'system';
}

export function saveAppearancePreference(mode) {
  return SecureStore.setItemAsync(APPEARANCE_KEY, mode);
}

export async function getLanguagePreference() {
  const stored = await SecureStore.getItemAsync(LANGUAGE_KEY);
  return ['en', 'hi'].includes(stored) ? stored : 'en';
}

export function saveLanguagePreference(language) {
  return SecureStore.setItemAsync(LANGUAGE_KEY, language);
}
