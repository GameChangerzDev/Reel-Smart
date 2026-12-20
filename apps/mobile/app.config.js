/** @type {import('@expo/config').ExpoConfig} */
const isDevelopmentVariant = process.env.APP_VARIANT === 'development';
const productionAndroidPackage = 'com.createinc.a0d94811d4bed4c27812aa3eee4f367d1';
const productionScheme = 'reelsmartapp.0d94811d-4bed-4c27-812a-a3eee4f367d1';
const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

module.exports = {
  name: isDevelopmentVariant ? 'Reel-Smart Dev' : 'Reel-Smart',
  slug: 'reel-smart',
  version: '1.1.0',
  orientation: 'portrait',
  // Keep this aligned with the owner of extra.eas.projectId.
  owner: 'reelsmart',
  // Keep the production scheme aligned with app.json; the development variant
  // uses a separate scheme so its callbacks cannot open the Play app.
  scheme: isDevelopmentVariant ? `${productionScheme}-dev` : productionScheme,
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  ios: {
    supportsTablet: true,
    // Keep the original iOS bundle ID — it's already registered in App Store Connect
    // and TestFlight. Changing it would create a brand-new app in ASC.
    bundleIdentifier: 'com.reel-smart.reel-smartai',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // Google Mobile Ads SDK checks for GADApplicationIdentifier at binary
      // load time (via +load methods) before any JS executes. Without this key
      // in Info.plist the app crashes with a fatal native exception on launch —
      // regardless of whether the JS ever calls MobileAds().initialize().
      // Set EXPO_PUBLIC_ADMOB_IOS_APP_ID to your real AdMob iOS App ID.
      // Fallback is the real Reel-Smart AdMob iOS App ID (not Google test ID).
      GADApplicationIdentifier:
        process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID || 'ca-app-pub-4572490617785343~7557602910',
      // ── GADDelayAppMeasurementInit ──────────────────────────────────────────
      // Prevents Google Mobile Ads SDK from auto-initialising Firebase App
      // Measurement at binary load time (before any JS runs). Without this flag,
      // the SDK initialises in Objective-C +load methods — before the JS bridge,
      // before the testflight-logger, and before our ErrorBoundary. Any native
      // failure at that point is an immediate launch crash with 0 logs.
      // With this flag, ALL SDK activity is deferred until our explicit
      // MobileAds().initialize() call in initAds() (wrapped in try/catch in a
      // useEffect), so any failure is safely caught and logged rather than crashing.
      GADDelayAppMeasurementInit: true,
      NSUserTrackingUsageDescription:
        'This app uses your activity data to show you personalized ads and improve your experience. Your privacy is important to us.',
      NSLocationWhenInUseUsageDescription:
        'Reel-Smart uses your location to detect freshwater vs saltwater, show nearby fish species, provide live weather and tide conditions, and tag your catches with GPS coordinates.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'Reel-Smart uses your location in the background to continuously update your fishing map, log accurate GPS coordinates for each catch, and refresh nearby species data as you move to new fishing spots.',
      NSLocationAlwaysUsageDescription:
        'Reel-Smart uses your location in the background to keep your fishing map, catch GPS tags, and nearby species updated while you fish.',
      NSCameraUsageDescription:
        'We need camera access to photograph your catch so AI can identify the fish species.',
      NSPhotoLibraryUsageDescription:
        'We need photo library access so you can upload catch photos for AI fish identification.',
      NSPhotoLibraryAddUsageDescription: 'We need photo library access to save your catch photos.',
      UIBackgroundModes: ['location'],
      // ── Permission strings for features actually used by Reel-Smart ──────
      // Only declare permissions for features the app actively uses.
      // Unused permission strings are removed per App Store Guideline 2.3.1(a).
    },
  },
  android: {
    // Android package names must follow Java naming rules — no hyphens allowed.
    package: isDevelopmentVariant
      ? `${productionAndroidPackage}.dev`
      : productionAndroidPackage,
    // Play currently has version code 80; the next production upload must be 81.
    // The development package is separate and does not use Play's version sequence.
    versionCode: isDevelopmentVariant ? 1 : 81,
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon-foreground.png',
      // Use a solid brand colour so the icon looks great on any launcher shape.
      backgroundColor: '#1E3A5F',
    },
    // Keyboard resize behaviour — keeps layout consistent when the soft keyboard opens.
    softwareKeyboardLayoutMode: 'pan',
    // Hermes is the default JS engine for Expo/React Native on Android.
    // Declaring it explicitly ensures Proguard keeps the correct rules.
    jsEngine: 'hermes',
    permissions: [
      // Camera — fish-ID photo capture
      'android.permission.CAMERA',
      // Location — freshwater / saltwater detection, fishing spot map
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      // Storage — legacy fallback for Android 12 and below
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      // READ_MEDIA_IMAGES and READ_MEDIA_VIDEO intentionally omitted & blocked:
      // Android 13+ uses the system Photo Picker via expo-image-picker without
      // broad media storage permissions (Google Play Photo & Video policy).
      // Background location — needed for continuous GPS tracking while fishing
      // (catch GPS tagging, fishing map updates, nearby species refresh).
      // Uses expo-task-manager background task approach, NOT a foreground service.
      // isAndroidForegroundServiceEnabled: false — no foreground service is started,
      // so FOREGROUND_SERVICE permission is intentionally omitted.
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      // FOREGROUND_SERVICE intentionally omitted — isAndroidForegroundServiceEnabled
      // is false; no foreground service is created. Declaring it without running one
      // would be flagged by Google Play as an undeclared or excess permission.
      // FOREGROUND_SERVICE_LOCATION intentionally omitted — not a core feature;
      // Google Play requires explicit policy justification for typed foreground services.
      // Internet — all API calls, RevenueCat, etc.
      'android.permission.INTERNET',
      // Billing — required by Google Play for in-app purchases
      'com.android.vending.BILLING',
    ],
    blockedPermissions: [
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
    ],
    // Verified App Links for both production web hosts. Keep each host in its
    // own filter so Android verifies each domain independently. Development
    // builds omit these filters so they cannot claim the Play app's domains.
    intentFilters: isDevelopmentVariant ? [] : [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          {
            scheme: 'http',
          },
          {
            scheme: 'https',
          },
          {
            host: 'reel-smart.com',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          {
            scheme: 'http',
          },
          {
            scheme: 'https',
          },
          {
            host: 'login.reel-smart.com',
            pathPrefix: '/',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
      {
        action: 'VIEW',
        data: [
          {
            scheme: 'reelsmartapp',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
    config: {
      googleMaps: {
        apiKey: googleMapsApiKey,
      },
    },
  },
  plugins: [
    [
      'expo-router',
      {
        sitemap: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#F1F7F6',
      },
    ],
    // expo-audio removed: not imported anywhere in the app.
    // Including the plugin caused android.permission.FOREGROUND_SERVICE to be
    // injected into the Android manifest at build time, which was not applicable.
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'static',
          enableSceneSupport: true,
        },
        android: {
          enableProguardInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
        },
      },
    ],
    // expo-video: supportsBackgroundPlayback and supportsPictureInPicture removed.
    // Those flags injected android.permission.FOREGROUND_SERVICE and
    // android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK, neither of which
    // apply — the app never plays video in the background or in a PiP window.
    // expo-video package removed entirely: not imported anywhere in the app.
    // Its plugin injected android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK
    // into the manifest, which Google Play flags as an undeclared/excess permission.
    // ── Google Mobile Ads ────────────────────────────────────────────────────
    // MUST be in app.config.js plugins — app.config.js fully replaces app.json's
    // plugins array, so the react-native-google-mobile-ads entry in app.json was
    // never running. Without this plugin the iOS build is missing SKAdNetworkItems
    // and the Android build is missing the required google-mobile-ads manifest entries.
    // iosAppId must match GADApplicationIdentifier in infoPlist above.
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: 'ca-app-pub-4572490617785343~3347511713',
        iosAppId: 'ca-app-pub-4572490617785343~7557602910',
      },
    ],
    'expo-font',
    'expo-secure-store',
    'expo-web-browser',
    // ── expo-location: enable background GPS tracking ────────────────────────
    // isAndroidBackgroundLocationEnabled: true — allows location updates while
    // the app is backgrounded during a fishing session via expo-task-manager's
    // background task mechanism. This does NOT start a foreground service;
    // isAndroidForegroundServiceEnabled is explicitly false to avoid injecting
    // FOREGROUND_SERVICE or FOREGROUND_SERVICE_LOCATION into the manifest.
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Reel-Smart uses your location to detect freshwater vs saltwater, show nearby fish species, provide live weather and tide conditions, and tag your catches with GPS coordinates.',
        locationAlwaysAndWhenInUsePermission:
          'Reel-Smart uses your location in the background to continuously update your fishing map, log accurate GPS coordinates for each catch, and refresh nearby species data as you move to new fishing spots.',
        locationAlwaysPermission:
          'Reel-Smart uses your location in the background to keep your fishing map, catch GPS tags, and nearby species updated while you fish.',
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: false,
      },
    ],
    // ── Location use-case metadata (Google Play policy compliance) ────────
    // Injects <uses-feature> tags for GPS + network location hardware and
    // ensures all three location permissions are explicitly declared with
    // the correct attributes so Google Play does not flag them as undeclared.
    './plugins/withLocationPermissions',
    // RevenueCat's React Native package is linked through Expo autolinking.
    // It does not provide an Expo config plugin, so declaring one here breaks
    // config resolution before Android native files can be generated.
    '@sentry/react-native/expo',
    './plugins/withAndroidProguard',
    // ── Final Info.plist enforcer — MUST be last ──────────────────────────────
    // Runs after every other plugin. Overwrites any generic SDK-injected
    // permission strings with Reel-Smart's accurate descriptions, deletes
    // keys for permissions the app does not use (Guideline 2.3.1(a)), and
    // locks ITSAppUsesNonExemptEncryption = false so export compliance is
    // answered automatically at upload time — no manual ASC declaration needed.
    './plugins/withEnforceInfoPlist',
  ],
  web: {
    bundler: 'metro',
    favicon: './assets/images/icon.png',
  },
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {
      origin: false,
    },
    // projectId is required for Expo Go to locate the right Metro proxy.
    // app.config.js takes precedence over app.json, so if this is missing
    // the projectId in app.json is silently lost — causing 502 on real devices.
    eas: {
      projectId: '1de74ad4-1dfc-4a01-b9a6-6b3c132d53b8',
    },
  },
};
