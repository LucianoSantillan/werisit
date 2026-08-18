const path = require('path');
const { spawnSync } = require('child_process');
const { assertAndroidTreeFresh } = require('./check-prebuild-freshness');

const mobileRoot = path.resolve(__dirname, '..', '..');

// .env is only read by react-native-dotenv for the JS bundle by default — load it
// into process.env too so build-time vars (e.g. SENTRY_AUTH_TOKEN for sentry-cli
// source-map upload) actually reach Gradle.
require('dotenv').config({ path: path.join(mobileRoot, '.env') });

/**
 * Run a Gradle task in apps/mobile/android (works on Unix and Windows).
 */
async function runGradle(task, extraEnv = {}) {
  await assertAndroidTreeFresh(mobileRoot);

  const androidDir = path.join(mobileRoot, 'android');
  const isWin = process.platform === 'win32';
  const gradle = path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew');

  const result = spawnSync(gradle, [task], {
    cwd: androidDir,
    env: { ...process.env, ...extraEnv },
    stdio: 'inherit',
    shell: isWin,
  });

  process.exit(result.status === null ? 1 : result.status);
}

module.exports = { runGradle, mobileRoot };
