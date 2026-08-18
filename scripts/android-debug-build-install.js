#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building DEBUG app (reuses existing android/ tree, no prebuild)...
   Only re-run prebuild if app.config.js, native deps, google-services.json,
   or SENTRY_DSN (.env) changed since the last prebuild — this is checked
   automatically and will tell you if it's stale.
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/android-debug-build.js', opts);
execSync('node scripts/android-debug-install.js', opts);
