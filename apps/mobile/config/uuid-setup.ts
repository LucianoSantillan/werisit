/**
 * Mobile UUID Setup
 * Configures the shared package to use expo-crypto for UUID generation
 */

import { setUUIDGenerator } from '@fordevreason/shared';
import * as Crypto from 'expo-crypto';

// Configure the shared package to use expo-crypto
setUUIDGenerator(() => {
  return Crypto.randomUUID();
});
