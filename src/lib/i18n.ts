import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';

const isClient = typeof window !== 'undefined';

const i18nInstance = i18n;

if (isClient) {
  i18nInstance
    .use(HttpBackend)
    .use(LanguageDetector);
}

i18nInstance
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: process.env.NODE_ENV === 'development',
    interpolation: {
      escapeValue: false,
    },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag', 'path', 'subdomain'],
      caches: ['localStorage'],
    },
    ns: ['common', 'auth', 'dashboard', 'onboarding', 'pricing', 'finance', 'operations', 'claims', 'verification'],
    defaultNS: 'common',
    nsSeparator: '.',
    react: {
      useSuspense: false, // Prevent suspense during SSR which can lead to timeouts
    },
  });

export default i18n;
