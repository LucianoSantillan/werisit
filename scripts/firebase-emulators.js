#!/usr/bin/env node

/**
 * Launches the Firebase Local Emulator Suite (Firestore + Storage) with
 * persistent-by-default data, or an empty dataset via `--fresh`.
 *
 * Why a wrapper instead of a raw npm script string: a bare
 * `firebase emulators:start --import <dir> --export-on-exit <dir>` hard-fails
 * on first run — `firebase-tools`' `findExportMetadata()` throws
 * `Directory "<dir>" does not exist.` when the import dir has never been
 * created (verified against the installed `firebase-tools` in
 * `lib/emulator/controller.js`). This script only adds `--import` once
 * `DATA_DIR/firebase-export-metadata.json` already exists, sidestepping that
 * failure on the very first run.
 */

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(REPO_ROOT, '.firebase-emulator-data');
const METADATA_FILE = path.join(DATA_DIR, 'firebase-export-metadata.json');

/**
 * Pure: builds the fixed argv array passed to `firebase emulators:start`.
 * Takes no environment input — `dataDir`/`metadataFile` default to the
 * hardcoded repo-root constants above and are never derived from
 * `process.argv`/`process.env` (see threat matrix: arbitrary path write).
 */
function buildEmulatorArgs({ fresh = false, dataDir = DATA_DIR, metadataFile = METADATA_FILE } = {}) {
  const args = ['emulators:start', '--only', 'firestore,storage'];
  if (!fresh && fs.existsSync(metadataFile)) {
    args.push('--import', dataDir);
  }
  args.push('--export-on-exit', dataDir);
  return args;
}

/** Prints host-mapping guidance so the high-likelihood "wrong host" mistake surfaces before startup. */
function printHostMappingHint(fresh) {
  console.log('[firebase-emulators] Starting Firestore (8089) + Storage (9199) emulators.');
  console.log('[firebase-emulators] App-side host mapping (FIREBASE_EMULATOR_HOST in .env):');
  console.log('[firebase-emulators]   Android emulator  -> default (10.0.2.2), you may omit the var');
  console.log("[firebase-emulators]   Physical device   -> set it to this machine's LAN IP");
  console.log('[firebase-emulators] After changing .env, reload the app with: npx expo start -c');
  if (fresh) {
    console.log('[firebase-emulators] --fresh: starting with an empty dataset (persisted data in DATA_DIR is left untouched).');
  }
}

/**
 * `argv` is injected for testability; defaults to the real `process.argv`.
 * `--fresh` is the only flag this script reads from argv.
 */
function main(argv = process.argv) {
  const fresh = argv.includes('--fresh');
  printHostMappingHint(fresh);
  const args = buildEmulatorArgs({ fresh });
  const child = spawn('firebase', args, {
    cwd: REPO_ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  child.on('exit', (code) => process.exit(code === null ? 1 : code));
}

if (require.main === module) {
  main();
}

module.exports = { buildEmulatorArgs, printHostMappingHint, main, REPO_ROOT, DATA_DIR, METADATA_FILE };
