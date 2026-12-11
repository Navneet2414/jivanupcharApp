import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../constants/translations';
import { getLanguagePreference, saveLanguagePreference } from '../services/settingsService';

const LanguageContext = createContext({
  language: 'en',
  setLanguage: async () => {},
  toggleLanguage: async () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    let active = true;
    getLanguagePreference()
      .then((saved) => {
        if (active) setLanguageState(saved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback(async (nextLang) => {
    const normalized = nextLang === 'hi' ? 'hi' : 'en';
    setLanguageState(normalized);
    try {
      await saveLanguagePreference(normalized);
    } catch {
      // Keep language for current session if SecureStore is unavailable.
    }
  }, []);

  const toggleLanguage = useCallback(async () => {
    await setLanguage(language === 'hi' ? 'en' : 'hi');
  }, [language, setLanguage]);

  const t = useCallback(
    (key, params) => {
      const table = translations[language] || translations.en;
      let text = table[key] ?? translations.en[key] ?? key;
      if (params && typeof text === 'string') {
        Object.entries(params).forEach(([paramKey, value]) => {
          text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(value ?? ''));
        });
      }
      return text;
    },
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t }),
    [language, setLanguage, toggleLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
