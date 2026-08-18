#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building RELEASE AAB (Play Store bundle) with a full prebuild reset (expo prebuild --clean)...
⚠️  Only needed when:
   - app.config.js changed (plugins, permissions, icon, etc.)
   - Native dependencies changed (package.json / autolinking)
   - google-services.json or SENTRY_DSN (.env) changed
   Just switching debug ↔ release? Use the faster:
     npm run android:release:bundle   (no prebuild)
   Note: this script always bumps versionCode first, so its own prebuild
   step never gets skipped — that's intentional for a new release build.
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/bump-android-version-code.js', opts);
execSync('node scripts/android-release-prebuild.js', opts);
execSync('node scripts/android-release-bundle.js', opts);

console.log('\n✅ AAB ready at android/app/build/outputs/bundle/release/app-release.aab');
