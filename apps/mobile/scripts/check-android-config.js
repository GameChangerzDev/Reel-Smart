const path = require('node:path');
const fs = require('node:fs');
const { getConfig } = require('@expo/config');

const projectRoot = path.resolve(__dirname, '..');
const productionAndroidPackage = 'com.createinc.a0d94811d4bed4c27812aa3eee4f367d1';
const developmentAndroidPackage = `${productionAndroidPackage}.dev`;
const ANDROID_PACKAGE_PATTERN = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidAndroidPackage(value) {
  return typeof value === 'string' && ANDROID_PACKAGE_PATTERN.test(value);
}

function getEffectiveApplicationId(profileName, profiles, sectionName, visiting = []) {
  if (!Object.prototype.hasOwnProperty.call(profiles, profileName)) {
    throw new Error(`EAS ${sectionName} profile "${profileName}" is missing.`);
  }

  const profile = profiles[profileName];
  if (!isPlainObject(profile)) {
    throw new Error(`EAS ${sectionName} profile "${profileName}" is invalid.`);
  }

  if (visiting.includes(profileName)) {
    throw new Error(`EAS ${sectionName} profile inheritance contains a cycle at "${profileName}".`);
  }

  if (profile.env !== undefined && !isPlainObject(profile.env)) {
    throw new Error(`EAS ${sectionName} profile "${profileName}" has invalid "env" settings.`);
  }

  const android = profile.android;
  if (android !== undefined) {
    if (!isPlainObject(android)) {
      throw new Error(`EAS ${sectionName} profile "${profileName}" has invalid "android" settings.`);
    }

    if (Object.prototype.hasOwnProperty.call(android, 'applicationId')) {
      if (!isValidAndroidPackage(android.applicationId)) {
        throw new Error(
          `EAS ${sectionName} profile "${profileName}" has an invalid Android "applicationId" value.`,
        );
      }
      return android.applicationId;
    }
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

function validateEasAndroidApplicationIds(
  easConfig,
  androidPackage,
  selectedBuildProfile,
  validateSubmitProfiles = true
) {
  if (!isValidAndroidPackage(androidPackage)) {
    throw new Error('The resolved Expo Android package is missing or invalid.');
  }

  if (!isPlainObject(easConfig)) {
    throw new Error('EAS configuration must be an object.');
  }

  const sectionNames = selectedBuildProfile
    ? ['build', ...(validateSubmitProfiles ? ['submit'] : [])]
    : ['build', 'submit'];

  for (const sectionName of sectionNames) {
    const profiles = easConfig[sectionName];
    if (profiles === undefined) {
      if (sectionName === 'build' && selectedBuildProfile) {
        throw new Error(`EAS build profile "${selectedBuildProfile}" is missing.`);
      }
      continue;
    }

    if (!isPlainObject(profiles)) {
      throw new Error(`EAS ${sectionName} section must be an object.`);
    }

    const profileNames =
      sectionName === 'build' && selectedBuildProfile
        ? [selectedBuildProfile]
        : Object.keys(profiles);

    for (const profileName of profileNames) {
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

function validateProductionAppUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    throw new Error('EXPO_PUBLIC_APP_URL is not configured.');
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('EXPO_PUBLIC_APP_URL must be a valid https:// URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('EXPO_PUBLIC_APP_URL must use https:// for production builds.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.replit.dev') ||
    host.endsWith('.repl.co')
  ) {
    throw new Error('EXPO_PUBLIC_APP_URL must not point to a local or development host for production builds.');
  }

  return parsed.origin;
}

function validateProductionPlayStoreApiKey(rawKey) {
  if (typeof rawKey !== 'string' || rawKey.trim().length === 0) {
    throw new Error('EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY is not configured.');
  }

  const trimmed = rawKey.trim();
  if (!trimmed.startsWith('goog_') || trimmed.length <= 'goog_'.length) {
    throw new Error(
      'EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY must be a Google Play RevenueCat API key (starting with "goog_").',
    );
  }

  return true;
}

// Only these EAS profiles may ship with every user unlocked as Pro.
const FORCE_PRO_TEST_PROFILES = ['preview', 'preview-android', 'android-smoke'];

function validateForcePro(forcePro, buildProfile) {
  if (forcePro === 'true' && !FORCE_PRO_TEST_PROFILES.includes(buildProfile)) {
    throw new Error(
      'EXPO_PUBLIC_FORCE_PRO is "true", which would give every user Pro for free. ' +
        'Unset it or set it to "false" before building.',
    );
  }
}

function main() {
  // Runs for iOS too, ahead of the Android-only checks.
  try {
    validateForcePro(process.env.EXPO_PUBLIC_FORCE_PRO, process.env.EAS_BUILD_PROFILE);
  } catch (error) {
    console.error(`Build configuration check failed: ${error.message}`);
    process.exitCode = 1;
    return;
  }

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
  if (!isValidAndroidPackage(androidPackage)) {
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

  if (!isPlainObject(easConfig)) {
    console.error('Android build configuration check failed: EAS configuration must be an object.');
    process.exitCode = 1;
    return;
  }

  const appVariant = process.env.APP_VARIANT === 'development' ? 'development' : 'production';
  const selectedBuildProfile =
    process.env.EAS_BUILD_PROFILE ||
    (appVariant === 'development' ? 'development-android' : undefined);

  const selectedProfile = isPlainObject(easConfig.build)
    ? easConfig.build[selectedBuildProfile]
    : undefined;
  const selectedProfileIsDevelopment =
    Boolean(selectedBuildProfile) &&
    isPlainObject(selectedProfile) &&
    isPlainObject(selectedProfile.env) &&
    selectedProfile.env.APP_VARIANT === 'development';

  try {
    validateEasAndroidApplicationIds(
      easConfig,
      androidPackage,
      selectedBuildProfile,
      !selectedProfileIsDevelopment
    );
  } catch (error) {
    console.error(`Android build configuration check failed: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (selectedBuildProfile) {
    const expectedPackage = selectedProfileIsDevelopment
      ? developmentAndroidPackage
      : productionAndroidPackage;

    if (androidPackage !== expectedPackage) {
      console.error(
        `Android build configuration check failed: EAS build profile "${selectedBuildProfile}" does not match the resolved Android application variant.`,
      );
      process.exitCode = 1;
      return;
    }
  }

  const mapsKey = android?.config?.googleMaps?.apiKey;
  if (typeof mapsKey !== 'string' || mapsKey.trim().length === 0) {
    console.error('Android build configuration check failed: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.');
    process.exitCode = 1;
    return;
  }

  let productionAppOrigin;
  let productionPlayKeyConfigured = false;
  if (appVariant !== 'development' && !selectedProfileIsDevelopment) {
    try {
      productionAppOrigin = validateProductionAppUrl(process.env.EXPO_PUBLIC_APP_URL);
      productionPlayKeyConfigured = validateProductionPlayStoreApiKey(
        process.env.EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY,
      );
    } catch (error) {
      console.error(`Android build configuration check failed: ${error.message}`);
      process.exitCode = 1;
      return;
    }
  }

  console.log(`Android package: ${androidPackage}`);
  console.log('Google Maps API key: configured (value hidden)');
  if (productionAppOrigin) {
    console.log(`App API URL: ${productionAppOrigin}`);
  }
  if (productionPlayKeyConfigured) {
    console.log('RevenueCat Play Store API key: configured (value hidden)');
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  validateEasAndroidApplicationIds,
  validateForcePro,
  validateProductionAppUrl,
  validateProductionPlayStoreApiKey,
};
