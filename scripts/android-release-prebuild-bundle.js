#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building RELEASE AAB (Play Store bundle) with prebuild...
⚠️  Use this when:
   - Switching from debug to release
   - After dependency changes
   - After app.config.js changes
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/bump-android-version-code.js', opts);
execSync('node scripts/android-release-prebuild.js', opts);
execSync('node scripts/android-release-bundle.js', opts);

console.log('\n✅ AAB ready at android/app/build/outputs/bundle/release/app-release.aab');
