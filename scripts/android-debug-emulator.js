#!/usr/bin/env node

// Builds and runs the debug app on the EMULATOR with Metro on port 8081.
// Metro stays attached so you see logs in this terminal.
//
// Use this in one terminal, and run android-debug-physical.js in another
// terminal to have separate log streams for each device.
// Each script uses a different Metro port (8081 vs 8082) so they don't conflict.

const { execSync, spawn } = require('child_process');

const PORT = '8081';

// Find emulator device
const devices = execSync('adb devices').toString();
const emulator = devices.split('\n').find(line => line.startsWith('emulator-'));
if (!emulator) {
  console.error('No emulator found. Start one first.');
  process.exit(1);
}
const serial = emulator.split('\t')[0];
// Expo resolves emulator names via `adb emu avd name` (the AVD name, e.g. "Medium_Phone_API_36.1")
const avdRaw = execSync(`adb -s ${serial} emu avd name`).toString();
const deviceName = avdRaw.split('\n')[0].trim();
console.log(`\n📱 Targeting emulator: ${deviceName} (${serial}) on Metro port ${PORT}\n`);

// Free the Metro port if a stale process is still holding it (avoids the
// interactive "Use port 8082 instead?" prompt from Expo CLI).
try {
  const netstatOut = execSync(`netstat -ano | findstr :${PORT} | findstr LISTENING`).toString();
  const pids = new Set(
    netstatOut
      .split('\n')
      .map(line => line.trim().split(/\s+/).pop())
      .filter(Boolean)
  );
  for (const pid of pids) {
    execSync(`taskkill /F /PID ${pid}`);
    console.log(`🔪 Freed port ${PORT} (was PID ${pid})`);
  }
} catch {
  // Nothing listening on PORT — nothing to free.
}

const child = spawn('expo', ['run:android', '--variant', 'debug', '--device', deviceName], {
  env: {
    ...process.env,
    RCT_METRO_PORT: PORT,
    APP_VARIANT: 'debug',
    ANDROID_SERIAL: serial
  },
  stdio: 'inherit',
  shell: true
});

child.on('exit', (code) => process.exit(code || 0));
child.on('error', (error) => {
  console.error('Failed to start process:', error);
  process.exit(1);
});
