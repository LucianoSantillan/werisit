#!/usr/bin/env node

const { spawn } = require('child_process');

console.log('This works and shows logs');
console.log('Not refreshing screen??? Open and close de app!!');

const child = spawn('expo', ['run:android', '--variant', 'release', '--device'], {
  env: {
    ...process.env,
    RCT_METRO_PORT: '8082',
    APP_VARIANT: 'release'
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