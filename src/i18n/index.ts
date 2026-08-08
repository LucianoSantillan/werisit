import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import es from './locales/es.json';

export type AppLanguage = 'en' | 'es';
export type LanguagePreference = AppLanguage | 'system';

const LANGUAGE_OVERRIDE_KEY = '@language_override';
const SUPPORTED_LANGUAGES: AppLanguage[] = ['en', 'es'];

function resolveDeviceLanguage(): AppLanguage {
  const deviceLanguageCode = Localization.getLocales()[0]?.languageCode;
  return SUPPORTED_LANGUAGES.includes(deviceLanguageCode as AppLanguage)
    ? (deviceLanguageCode as AppLanguage)
    : 'en';
}

async function resolveInitialLanguage(): Promise<AppLanguage> {
  const override = await AsyncStorage.getItem(LANGUAGE_OVERRIDE_KEY);
  if (SUPPORTED_LANGUAGES.includes(override as AppLanguage)) {
    return override as AppLanguage;
  }
  return resolveDeviceLanguage();
}

export async function initI18n(): Promise<void> {
  const initialLanguage = await resolveInitialLanguage();

  await i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      es: { translation: es },
    },
    lng: initialLanguage,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
}

export async function setAppLanguage(preference: LanguagePreference): Promise<void> {
  if (preference === 'system') {
    await AsyncStorage.removeItem(LANGUAGE_OVERRIDE_KEY);
    await i18n.changeLanguage(resolveDeviceLanguage());
    return;
  }

  await AsyncStorage.setItem(LANGUAGE_OVERRIDE_KEY, preference);
  await i18n.changeLanguage(preference);
}

export function getCurrentLanguage(): AppLanguage {
  return SUPPORTED_LANGUAGES.includes(i18n.language as AppLanguage)
    ? (i18n.language as AppLanguage)
    : 'en';
}

export default i18n;
