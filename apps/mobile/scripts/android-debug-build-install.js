#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building DEBUG app...
⚠️  Switching from release? Run: npm run android:debug:prebuild-build-install
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/android-debug-build.js', opts);
execSync('node scripts/android-debug-install.js', opts);
