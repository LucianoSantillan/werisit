#!/usr/bin/env node
//DEPRECATED. New scripts for multi devices: "android:debug:emulator" and "android:debug:physical".
const { spawn } = require('child_process');

console.log('This works and shows logs');
console.log('Not refreshing screen??? Open and close de app!!');

const child = spawn('expo', ['run:android', '--variant', 'debug', '--device'], {
  env: {
    ...process.env,
    RCT_METRO_PORT: '8081',
    APP_VARIANT: 'debug'
  },
  stdio: 'inherit',
  shell: true
});

child.on('exit', (code) => {
  process.exit(code || 0);
});

child.on('error', (error) => {
  console.error('Failed to start process:', error);
  process.exit(1);
});