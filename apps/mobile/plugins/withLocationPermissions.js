const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * withLocationPermissions
 *
 * Comprehensive Android manifest patch for location permission declarations.
 *
 * What this does
 * ──────────────
 *
 * 1. <uses-feature> tags
 *    Google Play's policy scanner requires these to confirm the app has a
 *    genuine hardware reason for each permission tier.  Without them the
 *    permissions appear "undeclared" even if they're in the permissions array.
 *      • android.hardware.location        — confirms a real location use-case
 *      • android.hardware.location.gps   — maps to ACCESS_FINE_LOCATION
 *      • android.hardware.location.network — maps to ACCESS_COARSE_LOCATION
 *    All set required="false" so the app is not hard-filtered from devices
 *    that lack GPS hardware.
 *
 * 2. Explicit <uses-permission> declarations
 *    All location-related permissions are declared directly in the manifest
 *    with proper attributes so Play's scanner sees them as intentional, not
 *    accidental inclusions from a third-party SDK.
 *
 * Permissions declared
 * ────────────────────
 *  ACCESS_FINE_LOCATION        — precise GPS tagging of catch locations and
 *                                the real-time fishing spot map
 *  ACCESS_COARSE_LOCATION      — network-based fallback in low-signal areas
 *                                (indoor marinas, covered boat ramps)
 *  ACCESS_BACKGROUND_LOCATION  — location updates while the app is backgrounded
 *                                during a fishing session, via expo-task-manager
 *                                background task (NOT a foreground service)
 *
 * Intentionally omitted
 * ─────────────────────
 *  FOREGROUND_SERVICE          — isAndroidForegroundServiceEnabled is false;
 *                                no foreground service is started by this app.
 *                                Declaring it without running one would appear
 *                                as an excess permission in Google Play review.
 *  FOREGROUND_SERVICE_LOCATION — typed foreground service permission (Android 14+);
 *                                not a core feature and requires explicit Google
 *                                Play policy justification.
 */
function withLocationPermissions(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;

    // ── 1. <uses-feature> tags ─────────────────────────────────────────────
    if (!manifest['uses-feature']) manifest['uses-feature'] = [];

    const requiredFeatures = [
      'android.hardware.location',
      'android.hardware.location.gps',
      'android.hardware.location.network',
    ];

    requiredFeatures.forEach((name) => {
      const alreadyPresent = manifest['uses-feature'].some(
        (f) => f['$'] && f['$']['android:name'] === name
      );
      if (!alreadyPresent) {
        manifest['uses-feature'].push({
          $: { 'android:name': name, 'android:required': 'false' },
        });
      }
    });

    // ── 2. Explicit <uses-permission> declarations ─────────────────────────
    if (!manifest['uses-permission']) manifest['uses-permission'] = [];

    const locationPermissions = [
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      // FOREGROUND_SERVICE intentionally omitted — isAndroidForegroundServiceEnabled
      // is false; no foreground service is running. Declaring it without using it
      // would be flagged by Google Play as an undeclared or excess permission.
      // FOREGROUND_SERVICE_LOCATION intentionally omitted — not a core feature;
      // Google Play requires explicit policy justification for typed foreground services.
    ];

    locationPermissions.forEach((name) => {
      const alreadyPresent = manifest['uses-permission'].some(
        (p) => p['$'] && p['$']['android:name'] === name
      );
      if (!alreadyPresent) {
        manifest['uses-permission'].push({ $: { 'android:name': name } });
      }
    });

    // ── 3. Remove any stale / injected permissions the app does not use ────
    // Guard against them being injected by expo-location or another SDK when
    // isAndroidForegroundServiceEnabled is false but stale manifest entries
    // remain from a previous build or a third-party plugin.
    //
    // ACTIVITY_RECOGNITION: the app has no pedometer / step-count / fitness
    // features. This permission gets merged in by third-party SDKs —
    // historically expo-sensors' Pedometer module and Google Play Services
    // Ads (viewability measurement) — so it is stripped defensively here.
    //
    // FOREGROUND_SERVICE_MEDIA_PLAYBACK: the app never plays audio or video
    // in the background. This permission gets merged in by media SDKs
    // (historically expo-video's plugin) and is stripped defensively here.
    const stalePermissions = new Set([
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
      'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
      'android.permission.ACTIVITY_RECOGNITION',
    ]);
    manifest['uses-permission'] = (manifest['uses-permission'] || []).filter(
      (p) => !(p['$'] && stalePermissions.has(p['$']['android:name']))
    );

    return cfg;
  });
}

module.exports = withLocationPermissions;
