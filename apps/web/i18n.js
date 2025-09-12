import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';
import { initReactI18next } from 'react-i18next';

i18next
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: {
      'es-ES': ['es'],
      'default': ['en']
    },
    debug: process.env.NODE_ENV === 'development',
    interpolation: {
      escapeValue: false, // React already does escaping
    },
    backend: {
      loadPath: 'public/locales/{{lng}}/common.json', // Path to your translation files
    },
    load: 'languageOnly', // Load base language only
  });

export default i18next;