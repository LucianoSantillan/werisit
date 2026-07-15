declare module '@env' {
  export const SENTRY_DSN: string;
  export const FIREBASE_API_KEY: string;
  export const FIREBASE_AUTH_DOMAIN: string;
  export const FIREBASE_PROJECT_ID: string;
  export const FIREBASE_STORAGE_BUCKET: string;
  export const FIREBASE_MESSAGING_SENDER_ID: string;
  export const FIREBASE_APP_ID: string;
  /** Named DB (e.g. debug). Omit or empty = (default). */
  export const FIREBASE_FIRESTORE_DATABASE: string | undefined;
  export const GOOGLE_WEB_CLIENT_ID: string;
  export const REVENUECAT_API_KEY_ANDROID: string;
  export const ANDROID_PREMIUM_SUBSCRIPTION_ID: string;
}
