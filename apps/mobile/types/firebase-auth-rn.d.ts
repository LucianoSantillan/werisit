import { Persistence } from 'firebase/auth';

// Metro resolves the RN-specific Firebase Auth build which exports getReactNativePersistence,
// but tsc reads the default browser/node types that don't include it.
declare module 'firebase/auth' {
  interface ReactNativeAsyncStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
