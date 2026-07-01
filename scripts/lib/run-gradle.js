const path = require('path');
const { spawnSync } = require('child_process');

const mobileRoot = path.resolve(__dirname, '..', '..');

/**
 * Run a Gradle task in apps/mobile/android (works on Unix and Windows).
 */
function runGradle(task, extraEnv = {}) {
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
