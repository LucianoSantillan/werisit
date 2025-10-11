/**
 * Web UUID Setup
 * Configures the shared package to use the uuid library for UUID generation
 */

import { setUUIDGenerator } from '@fordevreason/shared';
import { v4 as uuidv4 } from 'uuid';

// Configure the shared package to use the uuid library
setUUIDGenerator(() => {
  return uuidv4();
});
