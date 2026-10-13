#!/usr/bin/env node

/*
 * android-dev-js.js — one-command "see my JS changes on a device" launcher.
 *
 *   npm run android:dev:js -- --target emulator
 *   npm run android:dev:js -- --target physical
 *   npm run android:dev:js -- --target emulator --screenshot out.png
 *   npm run android:dev:js -- --stop              (stop the Metro it started)
 *
 * WHAT IT DOES
 *   Runs a fixed preflight, starts Metro in the background, points the device
 *   at it and launches the already-installed debug app, then exits (Metro keeps
 *   running; its log is in the OS temp dir, path printed at the end):
 *     1. adb sees a device of the requested kind (emulator: boots an AVD if none
 *        is running; physical: must already be plugged in and authorized).
 *     2. The debug APK (com.werisit.app) is installed on that device.
 *     3. node_modules exists in THIS checkout (runs `npm install` if not).
 *     4. .env exists in THIS checkout (we cannot create it; it holds secrets).
 *     5. The Metro port is free; if a stale node process holds it, it is killed
 *        by PID (anything that is not node aborts instead of being killed).
 *     6. `npx expo start --port <port>` is started and polled on /status.
 *     7. Requests the Android bundle once so the first (~1 min) build is done
 *        before the app asks for it (otherwise: blank screen at first launch).
 *     8. `adb reverse` + force-stop + launch via `monkey`, optional screenshot.
 *
 * WHY IT EXISTS
 *   Starting the app for a quick visual check went badly because each step was
 *   done by hand and the failures were silent or misleading:
 *     - A fresh git worktree has no node_modules, so Metro answered a red 404
 *       UnableToResolveError for expo-router/entry (the `tsc`/`jest` checks still
 *       pass because Node resolves modules from parent folders, which hid it).
 *     - An orphaned Metro kept port 8081, so a new `expo start` printed
 *       "Skipping dev server" and exited 0 with nothing running.
 *     - The existing skills described a full NATIVE build (`expo run:android`,
 *       ~9 min, and broken by the Windows 260-char path limit inside
 *       .claude/worktrees/) even when a debug APK was already installed and only
 *       JS changed. For JS-only changes the APK + Metro is all that is needed.
 *     - The debug app is a plain debuggable build WITHOUT expo-dev-client, so
 *       exp+...:// deep links do not work; the app must be started with `monkey`.
 *   This script encodes the correct sequence and stops with a clear message at
 *   the first thing that is wrong, instead of failing three steps later.
 *
 * WHAT IT DELIBERATELY DOES NOT DO
 *   - Build or install the APK. Native/config changes still go through
 *     `npm run android:debug:prebuild-build-install` (see AGENTS.md for building
 *     from a short root like C:\w\<name> because of the 260-char limit).
 *   - Read or copy .env (the user must do that).
 *
 * PORT NOTE
 *   Default port is 8081 for both targets: the debug app looks for Metro on
 *   localhost:8081 unless it was built with RCT_METRO_PORT (the old
 *   `android:debug:physical` bakes in 8082). If your physical-device APK came
 *   from that script, pass `--port 8082`.
 */

const { execFileSync, execSync, spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const APP_ID = 'com.werisit.app';
const PREFERRED_AVD = 'Pixel_7a_API_35';
const METRO_READY_TIMEOUT_MS = 120000;
const BOOT_TIMEOUT_MS = 180000;
const BUNDLE_TIMEOUT_MS = 300000;
const ROOT = path.resolve(__dirname, '..');
const IS_WIN = process.platform === 'win32';
const STATE_FILE = path.join(os.tmpdir(), 'werisit-android-dev-js.json');

function fail(message) {
  console.error(`\n❌ ${message}\n`);
  process.exit(1);
}

function step(message) {
  console.log(`▶ ${message}`);
}

function parseArgs(argv) {
  const args = { target: null, port: 8081, screenshot: null, stop: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--target') args.target = argv[++i];
    else if (arg === '--port') args.port = Number(argv[++i]);
    else if (arg === '--screenshot') args.screenshot = argv[++i];
    else if (arg === '--stop') args.stop = true;
    else fail(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(args.port)) fail('--port must be a number.');
  if (!args.stop && !['emulator', 'physical'].includes(args.target)) {
    fail('Missing or invalid --target. Use --target emulator or --target physical.');
  }
  return args;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function adb(args, options = {}) {
  return execFileSync('adb', args, { encoding: 'utf8', ...options });
}

// Returns [{ serial, state }] for every adb entry.
function listDevices() {
  return adb(['devices'])
    .split('\n')
    .slice(1)
    .map(line => line.trim().split(/\s+/))
    .filter(parts => parts.length >= 2 && parts[0])
    .map(([serial, state]) => ({ serial, state }));
}

function pickDevice(target) {
  const wantEmulator = target === 'emulator';
  const matching = listDevices().filter(d => d.serial.startsWith('emulator-') === wantEmulator);
  const ready = matching.find(d => d.state === 'device');
  const unauthorized = matching.find(d => d.state === 'unauthorized');
  return { ready, unauthorized };
}

async function ensureEmulator() {
  let { ready } = pickDevice('emulator');
  if (ready) return ready.serial;

  const avds = execSync('emulator -list-avds', { encoding: 'utf8' })
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);
  if (avds.length === 0) fail('No AVD found. Create one in Android Studio first.');
  const avd = avds.includes(PREFERRED_AVD) ? PREFERRED_AVD : avds[0];

  step(`No emulator running — starting ${avd} (takes 30-60s)`);
  const child = spawn('emulator', ['-avd', avd], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    shell: IS_WIN,
  });
  child.unref();

  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    ({ ready } = pickDevice('emulator'));
    if (ready) {
      const booted = adb(['-s', ready.serial, 'shell', 'getprop', 'sys.boot_completed']).trim();
      if (booted === '1') return ready.serial;
    }
    await sleep(2000);
  }
  return fail(`Emulator ${avd} did not finish booting within ${BOOT_TIMEOUT_MS / 1000}s.`);
}

function ensurePhysical() {
  const { ready, unauthorized } = pickDevice('physical');
  if (ready) return ready.serial;
  if (unauthorized) {
    fail('Phone is connected but "unauthorized". Unlock it and accept the USB debugging prompt, then retry.');
  }
  return fail('No physical device found. Connect it via USB and enable USB debugging (check `adb devices`).');
}

function ensureApkInstalled(serial) {
  const out = adb(['-s', serial, 'shell', 'pm', 'list', 'packages', APP_ID]);
  if (!out.includes(`package:${APP_ID}`)) {
    fail(
      `${APP_ID} is not installed on ${serial}. This script only starts Metro + the app; it does not build.\n` +
        '   Build and install the debug APK first: `npm run android:debug:prebuild-build-install`\n' +
        '   (from a short root like C:\\w\\<name> — see AGENTS.md, Windows 260-char path limit).'
    );
  }
}

function ensureDependencies() {
  if (!fs.existsSync(path.join(ROOT, 'node_modules', 'expo-router'))) {
    step('node_modules missing in this checkout — running npm install');
    execSync('npm install', { cwd: ROOT, stdio: 'inherit' });
  }
  if (!fs.existsSync(path.join(ROOT, '.env'))) {
    const mainEnv = path.join(mainCheckoutRoot(), '.env');
    fail(
      '.env is missing in this checkout. Copy it from the main checkout yourself ' +
        '(the paths below are real and ready to run, no placeholders to fill in):\n' +
        `   copy "${mainEnv}" "${path.join(ROOT, '.env')}"`
    );
  }
}

// The main checkout is always the first entry of `git worktree list`.
function mainCheckoutRoot() {
  try {
    const out = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
    const first = out.split(/\r?\n/).find((line) => line.startsWith('worktree '));
    if (first) return path.normalize(first.slice('worktree '.length));
  } catch {
    // fall through to ROOT
  }
  return ROOT;
}

// PIDs listening on `port` (Windows: netstat; elsewhere: lsof).
function listeningPids(port) {
  try {
    if (IS_WIN) {
      const out = execSync(`netstat -ano -p TCP | findstr :${port} | findstr LISTENING`, { encoding: 'utf8' });
      return [
        ...new Set(
          out
            .split('\n')
            .map(line => line.trim().split(/\s+/))
            .filter(parts => parts.length >= 5 && parts[1].endsWith(`:${port}`))
            .map(parts => parts[parts.length - 1])
        ),
      ];
    }
    return execSync(`lsof -ti tcp:${port} -sTCP:LISTEN`, { encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

function processName(pid) {
  try {
    if (IS_WIN) {
      const out = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { encoding: 'utf8' });
      return (out.split(',')[0] || '').replace(/"/g, '').toLowerCase();
    }
    return execSync(`ps -p ${pid} -o comm=`, { encoding: 'utf8' }).trim().toLowerCase();
  } catch {
    return '';
  }
}

function killPid(pid) {
  if (IS_WIN) execSync(`taskkill /PID ${pid} /F /T`, { stdio: 'ignore' });
  else process.kill(Number(pid), 'SIGKILL');
}

// Frees `port` only when the owner is a node process (a stale Metro).
function freePort(port) {
  for (const pid of listeningPids(port)) {
    const name = processName(pid);
    if (!name.startsWith('node')) {
      fail(`Port ${port} is held by "${name || 'unknown'}" (PID ${pid}), not node. Not killing it — free the port manually or use --port.`);
    }
    step(`Port ${port} held by stale node process (PID ${pid}) — killing it`);
    killPid(pid);
  }
}

async function metroStatus(port) {
  try {
    const res = await fetch(`http://localhost:${port}/status`);
    return (await res.text()).includes('packager-status:running');
  } catch {
    return false;
  }
}

async function startMetro(port) {
  const logFile = path.join(os.tmpdir(), `werisit-metro-${port}.log`);
  const logFd = fs.openSync(logFile, 'w');
  const child = spawn('npx', ['expo', 'start', '--port', String(port)], {
    cwd: ROOT,
    env: { ...process.env, APP_VARIANT: 'debug', CI: '1' },
    detached: true,
    stdio: ['ignore', logFd, logFd],
    windowsHide: true,
    shell: IS_WIN,
  });
  child.unref();
  fs.writeFileSync(STATE_FILE, JSON.stringify({ port, root: ROOT, logFile }));

  const deadline = Date.now() + METRO_READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await metroStatus(port)) return logFile;
    await sleep(1000);
  }
  return fail(`Metro did not report "running" on :${port} within ${METRO_READY_TIMEOUT_MS / 1000}s. See log: ${logFile}`);
}

// The first Android bundle after a Metro start takes ~1 min. Requesting it here
// (before launching the app) means the app loads from Metro's cache instead of
// sitting on a blank screen, and a screenshot taken right after is meaningful.
async function warmBundle(port) {
  step('Warming the Android bundle (first build takes ~1 min)');
  const url = `http://localhost:${port}/node_modules/expo-router/entry.bundle?platform=android&dev=true&minify=false`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(BUNDLE_TIMEOUT_MS) });
    if (!res.ok) fail(`Metro could not build the bundle (HTTP ${res.status}). Check the Metro log for the error.`);
    await res.arrayBuffer();
  } catch (error) {
    fail(`Bundle warm-up failed: ${error.message}`);
  }
}

function launchApp(serial, port) {
  adb(['-s', serial, 'reverse', `tcp:${port}`, `tcp:${port}`]);
  adb(['-s', serial, 'shell', 'am', 'force-stop', APP_ID]);
  adb(['-s', serial, 'shell', 'monkey', '-p', APP_ID, '-c', 'android.intent.category.LAUNCHER', '1']);
}

async function screenshot(serial, file) {
  step('Waiting for the app to render before the screenshot');
  await sleep(12000);
  const png = execFileSync('adb', ['-s', serial, 'exec-out', 'screencap', '-p'], { maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(file, png);
  console.log(`📸 Screenshot saved to ${path.resolve(file)}`);
}

function stop(port) {
  let stopPort = port;
  try {
    stopPort = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).port;
  } catch {
    // No state file: fall back to the --port value.
  }
  const pids = listeningPids(stopPort);
  if (pids.length === 0) return console.log(`Nothing listening on :${stopPort}.`);
  freePort(stopPort);
  return console.log(`🛑 Metro on :${stopPort} stopped.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.stop) return stop(args.port);

  const serial = args.target === 'emulator' ? await ensureEmulator() : ensurePhysical();
  console.log(`📱 ${args.target}: ${serial}`);
  ensureApkInstalled(serial);
  ensureDependencies();
  freePort(args.port);

  step(`Starting Metro on :${args.port} (this checkout: ${ROOT})`);
  const logFile = await startMetro(args.port);
  await warmBundle(args.port);
  launchApp(serial, args.port);
  console.log(`✅ App launched on ${serial}. Metro log: ${logFile}`);

  if (args.screenshot) await screenshot(serial, args.screenshot);
  console.log(`   Stop Metro later with: npm run android:dev:js -- --stop${args.port !== 8081 ? ` --port ${args.port}` : ''}`);
}

main().catch(error => fail(error.message));
