// Minimal i18n provider — a simple JSON translation dictionary with an EN/UR
// toggle (no extra library needed). Persists the choice, and flips the
// document direction to RTL when Urdu is selected.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.js';
import ur from './ur.js';

const DICTS = { en, ur };
export const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('ak-lang') || 'en');

  useEffect(() => {
    localStorage.setItem('ak-lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  const t = useMemo(
    () => (key, vars) => {
      let s = DICTS[lang][key] ?? DICTS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replaceAll(`{${k}}`, v);
        }
      }
      return s;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLang, t, dir: lang === 'ur' ? 'rtl' : 'ltr' }),
    [lang, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
