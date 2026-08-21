declare module '@env' {
  export const SENTRY_DSN: string;
  export const FIREBASE_API_KEY: string;
  export const FIREBASE_AUTH_DOMAIN: string;
  export const FIREBASE_PROJECT_ID: string;
  export const FIREBASE_STORAGE_BUCKET: string;
  export const FIREBASE_MESSAGING_SENDER_ID: string;
  export const FIREBASE_APP_ID: string;
  export const GOOGLE_WEB_CLIENT_ID: string;
  export const REVENUECAT_API_KEY_ANDROID: string;
  export const ANDROID_PREMIUM_SUBSCRIPTION_ID: string;
  /** `'true'` (case/whitespace-insensitive) connects debug builds to the local Firebase emulator suite instead of production. */
  export const USE_FIREBASE_EMULATOR: string | undefined;
  /** Emulator host override (bare hostname/IP). Defaults to the Android emulator loopback `10.0.2.2` when unset. */
  export const FIREBASE_EMULATOR_HOST: string | undefined;
}
