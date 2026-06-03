#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building RELEASE app with prebuild...
⚠️  Use this when:
   - Switching from debug to release
   - After dependency changes
   - After app.config.js changes
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/android-release-prebuild.js', opts);
execSync('node scripts/android-release-build.js', opts);
execSync('node scripts/android-release-install.js', opts);
