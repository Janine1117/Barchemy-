// Expo Router 5.1.11 expects query-string's older named CommonJS exports.
// query-string v10 exposes its API as the default export. Normalize that import
// without reverting to an older query-string release. Browser CI covers URL changes.
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('expo-router/package.json');
if (pkg.version !== '5.1.11') throw new Error('Review query-string compatibility before changing expo-router');
const root = path.dirname(require.resolve('expo-router/package.json'));
const oldLine = 'const queryString = __importStar(require("query-string"));';
const newLine = 'const queryStringModule = require("query-string"); const queryString = queryStringModule.default ?? queryStringModule;';
for (const name of ['getPathFromState.js', 'getPathFromState-forks.js']) {
  const file = path.join(root, 'build/fork', name);
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes(oldLine) && !source.includes(newLine)) {
    fs.writeFileSync(file, source.replace(oldLine, newLine));
    console.log('Applied query-string export compatibility:', name);
  } else if (!source.includes(oldLine) && source.includes(newLine)) {
    console.log('Query-string compatibility already applied:', name);
  } else {
    throw new Error('Unexpected Expo Router source; review query-string compatibility: ' + name);
  }
}
