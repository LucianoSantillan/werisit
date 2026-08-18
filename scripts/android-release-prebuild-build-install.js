#!/usr/bin/env node

const { execSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

console.log(`
ℹ️  Building RELEASE app with a full prebuild reset (expo prebuild --clean)...
⚠️  Only needed when:
   - app.config.js changed (plugins, permissions, icon, etc.)
   - Native dependencies changed (package.json / autolinking)
   - google-services.json or keystore.properties changed
   Just switching debug ↔ release? Use the faster:
     npm run android:release:build-install   (no prebuild)
`);

const opts = { cwd: mobileRoot, stdio: 'inherit' };

execSync('node scripts/android-release-prebuild.js', opts);
execSync('node scripts/android-release-build.js', opts);
execSync('node scripts/android-release-install.js', opts);
