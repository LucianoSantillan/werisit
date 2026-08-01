#!/usr/bin/env node

// Builds and runs the debug app on a PHYSICAL DEVICE with Metro on port 8082.
// Metro stays attached so you see logs in this terminal.
//
// Use this in one terminal, and run android-debug-emulator.js in another
// terminal to have separate log streams for each device.
// Each script uses a different Metro port (8081 vs 8082) so they don't conflict.
//
// Runs `adb reverse` to forward port 8082 from the physical device to your
// machine, so the device can reach Metro over USB (no WiFi config needed).

const { execSync, spawn } = require('child_process');

const PORT = '8082';

// Kill whatever holds PORT, no matter what process it is, so Expo never
// falls back to skipping the dev server because of a stale Metro process.
function killPort(port) {
  try {
    if (process.platform === 'win32') {
      const out = execSync(`netstat -ano | findstr :${port}`).toString();
      const pids = new Set(
        out.split('\n')
          .map(line => line.trim().split(/\s+/).pop())
          .filter(pid => pid && /^\d+$/.test(pid))
      );
      for (const pid of pids) {
        try {
          execSync(`taskkill /PID ${pid} /F`);
          console.log(`🔪 Killed process ${pid} on port ${port}`);
        } catch (e) {}
      }
    } else {
      const out = execSync(`lsof -ti tcp:${port}`).toString();
      const pids = out.split('\n').map(p => p.trim()).filter(Boolean);
      for (const pid of pids) {
        try {
          execSync(`kill -9 ${pid}`);
          console.log(`🔪 Killed process ${pid} on port ${port}`);
        } catch (e) {}
      }
    }
  } catch (e) {
    // No process on that port, nothing to do.
  }
}

killPort(PORT);

// Find physical device (any non-emulator device)
const devices = execSync('adb devices').toString();
const physical = devices.split('\n').find(
  line => line.includes('\tdevice') && !line.startsWith('emulator-')
);
if (!physical) {
  console.error('No physical device found. Connect one via USB and enable USB debugging.');
  process.exit(1);
}
const serial = physical.split('\t')[0];
// Expo uses the model name from `adb devices -l` (underscores, not spaces)
const devicesLong = execSync('adb devices -l').toString();
const deviceLine = devicesLong.split('\n').find(line => line.startsWith(serial));
const modelMatch = deviceLine && deviceLine.match(/model:(\S+)/);
const deviceName = modelMatch ? modelMatch[1] : serial;
console.log(`\n📱 Targeting physical device: ${deviceName} (${serial}) on Metro port ${PORT}\n`);

// Forward Metro port from device to host via USB
execSync(`adb -s ${serial} reverse tcp:${PORT} tcp:${PORT}`);
console.log(`✅ adb reverse tcp:${PORT} → tcp:${PORT}\n`);

const child = spawn('expo', ['run:android', '--variant', 'debug', '--device', deviceName], {
  env: {
    ...process.env,
    RCT_METRO_PORT: PORT,
    APP_VARIANT: 'debug',
    ANDROID_SERIAL: serial
  },
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

child.on('exit', (code) => process.exit(code || 0));
child.on('error', (error) => {
  console.error('Failed to start process:', error);
  process.exit(1);
});
