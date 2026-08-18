#!/usr/bin/env node

const { mobileRoot } = require('./lib/run-gradle');
const { assertAndroidTreeFresh } = require('./lib/check-prebuild-freshness');

assertAndroidTreeFresh(mobileRoot).then(() => {
  console.log('✅ android/ is in sync with app.config.js, plugins, and native deps.');
  process.exit(0);
});
