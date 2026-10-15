const path = require('path');

const RELEASE_BRANCH = 'main';
const SERVICE_ACCOUNT_FILE = 'items-d4904-a43b0cb6297e.json';
const REQUIRED_FILES = ['.env', 'keystore.properties', SERVICE_ACCOUNT_FILE];

function parseArgs(argv) {
  const options = { dryRun: false, push: false };
  for (const arg of argv) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--push') options.push = true;
    else throw new Error(`Unknown argument: ${arg} (supported: --dry-run, --push)`);
  }
  return options;
}

function readVersionInfo(source) {
  const codeMatch = source.match(/versionCode:\s*(\d+)/);
  if (!codeMatch) throw new Error('Could not find android.versionCode in app.config.js');
  const versionMatch = source.match(/^\s*version:\s*['"]([^'"]+)['"]/m);
  if (!versionMatch) throw new Error('Could not find expo.version in app.config.js');
  return { version: versionMatch[1], versionCode: parseInt(codeMatch[1], 10) };
}

// e.g. v1.0.0-build30 (not v1.0.0-30, which semver tooling reads as a prerelease)
function buildReleaseTag(version, versionCode) {
  return `v${version}-build${versionCode}`;
}

function buildPushCommands(tag) {
  return [`git push origin ${RELEASE_BRANCH}`, `git push origin ${tag}`];
}

// Each check returns an error message, or null when it passes. `exec(cmd, args)`
// returns trimmed stdout and throws on a non-zero exit.
function checkBranch(exec) {
  const branch = exec('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  return branch === RELEASE_BRANCH
    ? null
    : `Releases must run on "${RELEASE_BRANCH}" (current branch: "${branch}").`;
}

function checkCleanTree(exec) {
  return exec('git', ['status', '--porcelain']) === ''
    ? null
    : 'Working tree is not clean. Commit or discard your changes first.';
}

function checkUpToDate(exec) {
  try {
    exec('git', ['fetch', 'origin', RELEASE_BRANCH]);
  } catch (err) {
    return `Could not fetch origin/${RELEASE_BRANCH}: ${err.message}`;
  }
  const head = exec('git', ['rev-parse', 'HEAD']);
  const remote = exec('git', ['rev-parse', `origin/${RELEASE_BRANCH}`]);
  return head === remote ? null : `HEAD is not up to date with origin/${RELEASE_BRANCH}. Pull or push first.`;
}

function checkRequiredFiles(exists, root, files = REQUIRED_FILES) {
  return files
    .filter((file) => !exists(path.join(root, file)))
    .map((file) => `Missing required local file: ${file}`);
}

function runPreflight({ exec, exists, root }) {
  const errors = [
    ...[checkBranch, checkCleanTree, checkUpToDate].map((check) => check(exec)).filter(Boolean),
    ...checkRequiredFiles(exists, root),
  ];
  return { ok: errors.length === 0, errors };
}

// Always a full (100%) rollout: the app has no users yet, so no --user-fraction.
function buildPromoteArgs() {
  return [
    'promoteArtifact',
    '--from-track',
    'alpha',
    '--promote-track',
    'production',
    '--release-status',
    'completed',
  ];
}

function checkPromoteFiles(exists, root, gradlePath) {
  const errors = checkRequiredFiles(exists, root, [SERVICE_ACCOUNT_FILE]);
  if (!exists(gradlePath)) {
    errors.push(`Missing ${gradlePath}. Run npm run release:play first so android/ is generated.`);
  }
  return errors;
}

function buildPlan({ version, versionCode, push }) {
  const next = versionCode + 1;
  const tag = buildReleaseTag(version, next);
  return [
    'Run npm run lint, npm run check-for-typescript-errors and npm test',
    `Bump android.versionCode in app.config.js (${versionCode} -> ${next})`,
    'Run expo prebuild --clean (APP_VARIANT=release)',
    'Build and upload the release AAB to the alpha track (gradlew publishReleaseBundle)',
    `Commit "chore(android): bump versionCode to ${next}" (only after a successful upload)`,
    `Tag ${tag}`,
    push ? 'Push commit and tag to origin' : 'Print the push commands (pass --push to run them)',
  ];
}

module.exports = {
  RELEASE_BRANCH,
  REQUIRED_FILES,
  SERVICE_ACCOUNT_FILE,
  parseArgs,
  readVersionInfo,
  buildReleaseTag,
  buildPushCommands,
  checkBranch,
  checkCleanTree,
  checkUpToDate,
  checkRequiredFiles,
  runPreflight,
  buildPromoteArgs,
  checkPromoteFiles,
  buildPlan,
};
