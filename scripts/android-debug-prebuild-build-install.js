#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building DEBUG app with prebuild...
⚠️  Use this when:
   - Switching from release to debug
   - After dependency changes
   - After app.config.js changes
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/android-debug-prebuild.js', opts);
execSync('node scripts/android-debug-build.js', opts);
execSync('node scripts/android-debug-install.js', opts);
