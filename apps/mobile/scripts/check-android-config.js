const path = require('node:path');
const fs = require('node:fs');
const { getConfig } = require('@expo/config');

const projectRoot = path.resolve(__dirname, '..');

function getEffectiveApplicationId(profileName, profiles, sectionName, visiting = []) {
  const profile = profiles[profileName];
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error(`EAS ${sectionName} profile "${profileName}" is invalid.`);
  }

  if (visiting.includes(profileName)) {
    throw new Error(`EAS ${sectionName} profile inheritance contains a cycle at "${profileName}".`);
  }

  const android = profile.android;
  if (
    android &&
    typeof android === 'object' &&
    Object.prototype.hasOwnProperty.call(android, 'applicationId')
  ) {
    return android.applicationId;
  }

  if (profile.extends === undefined) {
    return undefined;
  }
  if (typeof profile.extends !== 'string' || !profile.extends.trim()) {
    throw new Error(`EAS ${sectionName} profile "${profileName}" has an invalid "extends" value.`);
  }
  if (!Object.prototype.hasOwnProperty.call(profiles, profile.extends)) {
    throw new Error(
      `EAS ${sectionName} profile "${profileName}" extends unknown profile "${profile.extends}".`,
    );
  }

  return getEffectiveApplicationId(profile.extends, profiles, sectionName, [
    ...visiting,
    profileName,
  ]);
}

function validateEasAndroidApplicationIds(easConfig, androidPackage) {
  for (const sectionName of ['build', 'submit']) {
    const profiles = easConfig?.[sectionName];
    if (!profiles || typeof profiles !== 'object' || Array.isArray(profiles)) {
      continue;
    }

    for (const profileName of Object.keys(profiles)) {
      const applicationId = getEffectiveApplicationId(profileName, profiles, sectionName);
      if (applicationId !== undefined && applicationId !== androidPackage) {
        throw new Error(
          `EAS ${sectionName} profile "${profileName}" targets Android application ID ` +
            `"${applicationId}", but the resolved Expo Android package is "${androidPackage}".`,
        );
      }
    }
  }
}

function main() {
  if (process.env.EAS_BUILD_PLATFORM === 'ios') {
    console.log('Skipping Android-only configuration checks for iOS.');
    return;
  }

  let android;
  try {
    ({ exp: { android } } = getConfig(projectRoot, { skipPlugins: true }));
  } catch {
    console.error('Android build configuration check failed: unable to resolve the Expo app configuration.');
    process.exitCode = 1;
    return;
  }

  const androidPackage = android?.package;
  if (
    typeof androidPackage !== 'string' ||
    !/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(androidPackage)
  ) {
    console.error('Android build configuration check failed: the resolved Android package name is missing or invalid.');
    process.exitCode = 1;
    return;
  }

  let easConfig;
  try {
    easConfig = JSON.parse(fs.readFileSync(path.join(projectRoot, 'eas.json'), 'utf8'));
  } catch {
    console.error('Android build configuration check failed: unable to read the EAS configuration.');
    process.exitCode = 1;
    return;
  }

  try {
    validateEasAndroidApplicationIds(easConfig, androidPackage);
  } catch (error) {
    console.error(`Android build configuration check failed: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  const mapsKey = android?.config?.googleMaps?.apiKey;
  if (typeof mapsKey !== 'string' || mapsKey.trim().length === 0) {
    console.error('Android build configuration check failed: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.');
    process.exitCode = 1;
    return;
  }

  console.log(`Android package: ${androidPackage}`);
  console.log('Google Maps API key: configured (value hidden)');
}

if (require.main === module) {
  main();
}

module.exports = { validateEasAndroidApplicationIds };
