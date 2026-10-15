const path = require('path');
const { spawnSync } = require('child_process');
const { assertAndroidTreeFresh } = require('./check-prebuild-freshness');

const mobileRoot = path.resolve(__dirname, '..', '..');

// .env is only read by react-native-dotenv for the JS bundle by default — load it
// into process.env too so build-time vars (e.g. SENTRY_AUTH_TOKEN for sentry-cli
// source-map upload) actually reach Gradle.
require('dotenv').config({ path: path.join(mobileRoot, '.env') });

function getGradlePath() {
  const isWin = process.platform === 'win32';
  return path.join(mobileRoot, 'android', isWin ? 'gradlew.bat' : 'gradlew');
}

/**
 * Run Gradle with the given args in apps/mobile/android (works on Unix and Windows)
 * and resolve with its exit status, so callers can run more steps afterwards.
 * Pass { checkFresh: false } for tasks that do not build (e.g. promoting a release).
 */
async function spawnGradle(args, extraEnv = {}, { checkFresh = true } = {}) {
  if (checkFresh) await assertAndroidTreeFresh(mobileRoot);

  const result = spawnSync(getGradlePath(), Array.isArray(args) ? args : [args], {
    cwd: path.join(mobileRoot, 'android'),
    env: { ...process.env, ...extraEnv },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  return result.status === null ? 1 : result.status;
}

/**
 * Run a Gradle task in apps/mobile/android and exit the process with its status.
 */
async function runGradle(task, extraEnv = {}) {
  process.exit(await spawnGradle(task, extraEnv));
}

module.exports = { runGradle, spawnGradle, getGradlePath, mobileRoot };
