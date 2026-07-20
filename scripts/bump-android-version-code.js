#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '..', 'app.config.js');
const source = fs.readFileSync(configPath, 'utf8');

const match = source.match(/versionCode:\s*(\d+)/);
if (!match) {
  console.error('❌ Could not find android.versionCode in app.config.js');
  process.exit(1);
}

const current = parseInt(match[1], 10);
const next = current + 1;

const updated = source.replace(/versionCode:\s*\d+/, `versionCode: ${next}`);
fs.writeFileSync(configPath, updated);

console.log(`✅ android.versionCode bumped: ${current} -> ${next}`);
