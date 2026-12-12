// Expo Router 5.1.11 can read stale store.state while handling navigation events.
// Read the current root navigation state for browser history instead.
// Keep this narrow patch version-checked, idempotent and covered by browser CI.
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('expo-router/package.json');
if (pkg.version !== '5.1.11') throw new Error('Review the Expo web-history patch before changing expo-router');
const file = path.join(path.dirname(require.resolve('expo-router/package.json')), 'build/fork/useLinking.js');
let source = fs.readFileSync(file, 'utf8');
const oldLine = 'const state = store.state;';
const newLine = 'const state = rootState; // Barchemy: use current navigation state for web history';
const oldCount = source.split(oldLine).length - 1;
const newCount = source.split(newLine).length - 1;
if (oldCount === 2 && newCount === 0) {
  source = source.split(oldLine).join(newLine);
  fs.writeFileSync(file, source);
  console.log('Applied Expo Router web-history state fix');
} else if (oldCount === 0 && newCount === 2) {
  console.log('Expo Router web-history state fix already applied');
} else {
  throw new Error('Unexpected Expo Router web-history source; review the patch');
}
