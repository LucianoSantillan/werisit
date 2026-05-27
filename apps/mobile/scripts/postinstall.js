#!/usr/bin/env node
/**
 * Post-install: build the shared workspace package from the monorepo root.
 * Failures are ignored so install can continue when the shared package is unavailable.
 */

const path = require('path');
const { execSync } = require('child_process');

const monorepoRoot = path.resolve(__dirname, '..', '..');

try {
  execSync('npm run build --workspace=@fordevreason/shared', {
    cwd: monorepoRoot,
    stdio: 'inherit',
  });
} catch {
  // Match previous `|| true` — do not fail mobile install if shared build fails.
}
