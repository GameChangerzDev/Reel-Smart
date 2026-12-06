/**
 * withEnforceInfoPlist.js
 *
 * Final-pass Expo config plugin that enforces the exact Info.plist values
 * required for App Store compliance.
 *
 * WHY THIS EXISTS
 * ───────────────
 * Expo SDK plugins (expo-location, react-native-google-mobile-ads, expo-camera,
 * expo-image-picker, etc.) each inject their own infoPlist keys during the
 * prebuild phase. Their defaults are generic strings like "$(PRODUCT_NAME) needs
 * access to …" — which (a) don't accurately describe Reel-Smart's actual use,
 * and (b) can trigger App Store Guideline 2.3.1(a) rejections for declaring
 * permissions the app doesn't use.
 *
 * Because this plugin is listed LAST in the plugins array in app.config.js, it
 * runs after every other plugin. It:
 *
 *   1. ENFORCES the correct, specific description strings for every permission
 *      Reel-Smart actually uses — overwriting any generic SDK default.
 *
 *   2. DELETES the plist keys for any permission that Reel-Smart does NOT use,
 *      regardless of whether a plugin injected them (Contacts, Calendar,
 *      Reminders, Microphone, SpeechRecognition, etc.).
 *
 *   3. LOCKS ITSAppUsesNonExemptEncryption = false so the export-compliance
 *      answer is baked into the binary itself. App Store Connect reads this
 *      flag directly from the IPA at upload time — no manual declaration needed.
 *
 * Adding a new SDK in future? Check its plugin source to see which plist keys
 * it injects, then either add them to ENFORCE_VALUES or DELETE_KEYS below.
 */

const { withInfoPlist } = require('@expo/config-plugins');

// ── Keys to SET / ENFORCE ─────────────────────────────────────────────────────
// These are the exact strings that must appear in the final Info.plist.
// Any prior plugin value for these keys will be overwritten.
const ENFORCE_VALUES = {
  // ── Export compliance — baked into the binary, no manual ASC declaration ──
  // Apple reads this flag from the IPA at upload and auto-answers the export
  // compliance questionnaire. App uses only standard HTTPS (TLS), which is
  // exempt from US export regulations (EAR 740.17 / MMKT exception).
  ITSAppUsesNonExemptEncryption: false,

  // ── Google Mobile Ads ──────────────────────────────────────────────────────
  // GADApplicationIdentifier is set by react-native-google-mobile-ads plugin but
  // we re-enforce it here so the app ID is always our real production ID.
  GADApplicationIdentifier:
    process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID || 'ca-app-pub-4572490617785343~7557602910',
  // Defer SDK auto-init to prevent launch crashes before the JS bridge is up.
  GADDelayAppMeasurementInit: true,

  // ── App Tracking Transparency ──────────────────────────────────────────────
  NSUserTrackingUsageDescription:
    'This app uses your activity data to show you personalized ads and improve your experience. Your privacy is important to us.',

  // ── Location — actively used for map, catch GPS, weather, tides ───────────
  NSLocationWhenInUseUsageDescription:
    'Reel-Smart uses your location to detect freshwater vs saltwater, show nearby fish species, provide live weather and tide conditions, and tag your catches with GPS coordinates.',
  NSLocationAlwaysAndWhenInUseUsageDescription:
    'Reel-Smart uses your location in the background to continuously update your fishing map, log accurate GPS coordinates for each catch, and refresh nearby species data as you move to new fishing spots.',
  NSLocationAlwaysUsageDescription:
    'Reel-Smart uses your location in the background to keep your fishing map, catch GPS tags, and nearby species updated while you fish.',

  // ── Camera & Photo Library — used for AI fish-ID photo capture ────────────
  NSCameraUsageDescription:
    'We need camera access to photograph your catch so AI can identify the fish species.',
  NSPhotoLibraryUsageDescription:
    'We need photo library access so you can upload catch photos for AI fish identification.',
  NSPhotoLibraryAddUsageDescription: 'We need photo library access to save your catch photos.',
};

// ── Keys to DELETE ────────────────────────────────────────────────────────────
// These permissions are NOT used by Reel-Smart. Declaring them would violate
// App Store Guideline 2.3.1(a). We delete them regardless of what any SDK
// plugin may have injected.
//
// If a future SDK starts genuinely requiring one of these, move it to
// ENFORCE_VALUES with an accurate description of why Reel-Smart needs it.
const DELETE_KEYS = [
  // Contacts — Reel-Smart never reads the device contact list
  'NSContactsUsageDescription',

  // Calendar & Reminders — no calendar or reminder features in the app
  'NSCalendarsUsageDescription',
  'NSCalendarsFullAccessUsageDescription',
  'NSRemindersUsageDescription',
  'NSRemindersFullAccessUsageDescription',

  // Microphone — no audio recording; fish ID is photo-only
  'NSMicrophoneUsageDescription',

  // Speech Recognition — no voice input anywhere in the app
  'NSSpeechRecognitionUsageDescription',

  // Face ID — no biometric authentication
  'NSFaceIDUsageDescription',

  // Motion — no accelerometer/gyroscope features
  'NSMotionUsageDescription',

  // Bluetooth — no BLE features
  'NSBluetoothAlwaysUsageDescription',
  'NSBluetoothPeripheralUsageDescription',

  // Health — no HealthKit integration
  'NSHealthShareUsageDescription',
  'NSHealthUpdateUsageDescription',

  // Home — no HomeKit integration
  'NSHomeKitUsageDescription',

  // NFC — no NFC features
  'NFCReaderUsageDescription',
];

/**
 * @param {import('@expo/config-plugins').ExpoConfig} config
 * @returns {import('@expo/config-plugins').ExpoConfig}
 */
function withEnforceInfoPlist(config) {
  return withInfoPlist(config, (cfg) => {
    const plist = cfg.modResults;

    // 1. Enforce correct values — overwrite any SDK-injected generic string
    for (const [key, value] of Object.entries(ENFORCE_VALUES)) {
      if (plist[key] !== value) {
        const prev = plist[key];
        plist[key] = value;
        if (prev !== undefined) {
          console.log(
            `[withEnforceInfoPlist] Overwrote ${key}:\n  was: ${JSON.stringify(prev)}\n  now: ${JSON.stringify(value)}`
          );
        }
      }
    }

    // 2. Delete keys for unused permissions — remove anything injected by SDKs
    for (const key of DELETE_KEYS) {
      if (key in plist) {
        delete plist[key];
        console.log(`[withEnforceInfoPlist] Deleted unused permission key: ${key}`);
      }
    }

    return cfg;
  });
}

module.exports = withEnforceInfoPlist;
