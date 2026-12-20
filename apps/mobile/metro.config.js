const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');
const fs = require('node:fs');
const { FileStore } = require('metro-cache');
const VIRTUAL_ROOT = path.join(__dirname, '.metro-virtual');
const VIRTUAL_ROOT_UNRESOLVED = path.join(VIRTUAL_ROOT, 'unresolved');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.maxWorkers = 6;

const WEB_ALIASES = {
  'expo-secure-store': path.resolve(__dirname, './polyfills/web/secureStore.web.ts'),
  'react-native-webview': path.resolve(__dirname, './polyfills/web/webview.web.tsx'),
  'react-native-safe-area-context': path.resolve(
    __dirname,
    './polyfills/web/safeAreaContext.web.tsx'
  ),
  'react-native-maps': path.resolve(__dirname, './polyfills/web/maps.web.tsx'),
  'react-native-web/dist/exports/SafeAreaView': path.resolve(
    __dirname,
    './polyfills/web/SafeAreaView.web.tsx'
  ),
  'react-native-web/dist/exports/Alert': path.resolve(__dirname, './polyfills/web/alerts.web.tsx'),
  'react-native-web/dist/exports/RefreshControl': path.resolve(
    __dirname,
    './polyfills/web/refreshControl.web.tsx'
  ),
  'expo-status-bar': path.resolve(__dirname, './polyfills/web/statusBar.web.tsx'),
  'expo-location': path.resolve(__dirname, './polyfills/web/location.web.ts'),
  './layouts/Tabs': path.resolve(__dirname, './polyfills/web/tabbar.web.tsx'),
  'expo-notifications': path.resolve(__dirname, './polyfills/web/notifications.web.tsx'),
  'expo-contacts': path.resolve(__dirname, './polyfills/web/contacts.web.ts'),
  'expo-font': path.resolve(__dirname, './polyfills/web/expo-font.web.ts'),
  'react-native-google-mobile-ads': path.resolve(
    __dirname,
    './polyfills/web/google-mobile-ads.web.tsx'
  ),
  'react-native-web/dist/exports/ScrollView': path.resolve(
    __dirname,
    './polyfills/web/scrollview.web.tsx'
  ),
  'expo-haptics': path.resolve(__dirname, './polyfills/web/haptics.web.ts'),
  'expo-clipboard': path.resolve(__dirname, './polyfills/web/clipboard.web.ts'),
  'expo-camera': path.resolve(__dirname, './polyfills/web/camera.web.tsx'),
  'expo-image-picker': path.resolve(__dirname, './polyfills/web/imagePicker.web.ts'),
  'expo-linking': path.resolve(__dirname, './polyfills/web/linking.web.ts'),
  'expo-web-browser': path.resolve(__dirname, './polyfills/web/webBrowser.web.ts'),
  'expo-document-picker': path.resolve(__dirname, './polyfills/web/documentPicker.web.ts'),
  // react-native-purchases loads a ~15k-line Svelte UMD bundle that crashes on
  // web. Route it to the same stub used for the native dev preview so the web
  // preview can render without hitting the native RevenueCat SDK.
  'react-native-purchases': path.resolve(
    __dirname,
    './polyfills/native/react-native-purchases.native.tsx'
  ),
  'react-native-purchases-ui': path.resolve(__dirname, './polyfills/shared/empty-component.tsx'),
};
const NATIVE_ALIASES = {
  'react-native-google-mobile-ads': path.resolve(
    __dirname,
    './polyfills/native/google-mobile-ads.native.tsx'
  ),
};
// Aliases that only apply outside production, unless a Test Store build opts
// into the real native RevenueCat module. The preview stub avoids loading
// browser-only package code under Hermes; the Test Store profile must override
// it so purchases/restores exercise RevenueCat's native SDK.
const DEV_ONLY_NATIVE_ALIASES = {
  'react-native-purchases': path.resolve(
    __dirname,
    './polyfills/native/react-native-purchases.native.tsx'
  ),
};
const SHARED_ALIASES = {
  'expo-image': path.resolve(__dirname, './polyfills/shared/expo-image.tsx'),
};
const normalizePath = (p) =>
  process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
const POLYFILL_DIRS = [
  normalizePath(path.join(__dirname, 'polyfills', 'native')) + path.sep,
  normalizePath(path.join(__dirname, 'polyfills', 'web')) + path.sep,
  normalizePath(path.join(__dirname, 'polyfills', 'shared')) + path.sep,
];
fs.mkdirSync(VIRTUAL_ROOT_UNRESOLVED, { recursive: true });
config.watchFolders = [...config.watchFolders, VIRTUAL_ROOT, VIRTUAL_ROOT_UNRESOLVED];

// Add web-specific alias configuration through resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  try {
    // Polyfills are not resolved by Metro
    const originPath = normalizePath(context.originModulePath);
    if (POLYFILL_DIRS.some((dir) => originPath.startsWith(dir))) {
      return context.resolveRequest(context, moduleName, platform);
    }
    // Wildcard alias for Expo Google Fonts
    if (moduleName.startsWith('@expo-google-fonts/') && moduleName !== '@expo-google-fonts/dev') {
      return context.resolveRequest(context, '@expo-google-fonts/dev', platform);
    }
    if (SHARED_ALIASES[moduleName] && !moduleName.startsWith('./polyfills/')) {
      return context.resolveRequest(context, SHARED_ALIASES[moduleName], platform);
    }
    if (platform === 'web') {
      // Only apply aliases if the module is one of our polyfills
      if (WEB_ALIASES[moduleName] && !moduleName.startsWith('./polyfills/')) {
        return context.resolveRequest(context, WEB_ALIASES[moduleName], platform);
      }
      return context.resolveRequest(context, moduleName, platform);
    }

    if (NATIVE_ALIASES[moduleName] && !moduleName.startsWith('./polyfills/')) {
      return context.resolveRequest(context, NATIVE_ALIASES[moduleName], platform);
    }
    if (
      DEV_ONLY_NATIVE_ALIASES[moduleName] &&
      !moduleName.startsWith('./polyfills/') &&
      process.env.EXPO_PUBLIC_APP_ENV !== 'PRODUCTION' &&
      process.env.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK !== 'true'
    ) {
      return context.resolveRequest(context, DEV_ONLY_NATIVE_ALIASES[moduleName], platform);
    }
    return context.resolveRequest(context, moduleName, platform);
  } catch (error) {
    throw error;
  }
};

const cacheDir = path.join(__dirname, 'caches');

config.cacheStores = () => [
  new FileStore({
    root: path.join(cacheDir, '.metro-cache'),
  }),
];
config.resetCache = false;
config.fileMapCacheDirectory = cacheDir;

const originalGetTransformOptions = config.transformer.getTransformOptions;

config.transformer = {
  ...config.transformer,
  getTransformOptions: async (entryPoints, options) => {
    if (options.dev === false) {
      fs.rmSync(cacheDir, { recursive: true, force: true });
      fs.mkdirSync(cacheDir);
    }
    return await originalGetTransformOptions(entryPoints, options);
  },
};

module.exports = config;
