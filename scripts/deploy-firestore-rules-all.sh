#!/usr/bin/env bash
# Deploy the same firestore.rules to BOTH (default) and debug — the CLI only
# accepts one database per firebase.json, so we patch, deploy, restore.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT
cp firebase.json "$TMP"

node <<'NODE'
const fs = require('fs');
const p = 'firebase.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
j.firestore = {
  database: '(default)',
  rules: 'firestore.rules',
  indexes: 'firestore.indexes.json',
};
fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
NODE
firebase deploy --only firestore:rules

mv "$TMP" firebase.json

firebase deploy --only firestore:rules

echo "Deployed firestore.rules to (default) and debug."
