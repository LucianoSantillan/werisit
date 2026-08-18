#!/usr/bin/env node

const { mobileRoot } = require('./lib/run-gradle');
const { assertAndroidTreeFresh } = require('./lib/check-prebuild-freshness');

assertAndroidTreeFresh(mobileRoot).then(() => process.exit(0));
