#!/usr/bin/env node
/**
 * EAS Build pre-install hook: install monorepo dependencies with legacy-peer-deps.
 *
 * WHAT IT DOES
 *   Runs `npm ci --legacy-peer-deps` from the monorepo root (parent of apps/mobile).
 *
 * WHY IT'S NEEDED
 *   - EAS detects that apps/mobile is in an npm workspace and runs install from
 *     the monorepo root. Before the default install step, EAS runs this hook.
 *   - The monorepo has peer dependency conflicts (e.g. apps/web uses @mui/x-tree-view
 *     which expects React 17/18, while the root has React 19). Without --legacy-peer-deps,
 *     `npm ci` fails with ERESOLVE and the EAS build never reaches prebuild.
 *   - Running npm ci here with --legacy-peer-deps ensures the install succeeds. The
 *     root .npmrc also sets legacy-peer-deps=true so EAS’s own install step behaves
 *     the same way.
 *
 * WHEN IT RUNS
 *   Only during EAS Build, before the main install step. Not used for local development.
 */

const path = require('path');
const { execSync } = require('child_process');

const monorepoRoot = path.resolve(__dirname, '..', '..');
console.log('[eas-build-pre-install] Running npm ci --legacy-peer-deps at', monorepoRoot);

execSync('npm ci --legacy-peer-deps', {
  cwd: monorepoRoot,
  stdio: 'inherit',
});
