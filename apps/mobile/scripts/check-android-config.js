const path = require('node:path');
const { getConfig } = require('@expo/config');

const projectRoot = path.resolve(__dirname, '..');

if (process.env.EAS_BUILD_PLATFORM === 'ios') {
  console.log('Skipping Android-only configuration checks for iOS.');
  process.exit(0);
}

function fail(message) {
  console.error(`Android build configuration check failed: ${message}`);
  process.exit(1);
}

let android;
try {
  ({ exp: { android } } = getConfig(projectRoot, { skipPlugins: true }));
} catch {
  fail('unable to resolve the Expo app configuration.');
}

const androidPackage = android?.package;
if (
  typeof androidPackage !== 'string' ||
  !/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(androidPackage)
) {
  fail('the resolved Android package name is missing or invalid.');
}

const mapsKey = android?.config?.googleMaps?.apiKey;
if (typeof mapsKey !== 'string' || mapsKey.trim().length === 0) {
  fail('EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.');
}

console.log(`Android package: ${androidPackage}`);
console.log('Google Maps API key: configured (value hidden)');
