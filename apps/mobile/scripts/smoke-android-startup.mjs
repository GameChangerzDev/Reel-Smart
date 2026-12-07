import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const mobileDirectory = path.resolve(scriptDirectory, '..');
const packageName = 'com.createinc.a0d94811d4bed4c27812aa3eee4f367d1';
const startupTimeoutMs = 75_000;
const stabilityWindowMs = 8_000;
const pollIntervalMs = 2_000;
const firstScreenText = "Let's Go";
const logcatError =
  /\bFATAL EXCEPTION\b|\bE(?:\/|\s+)AndroidRuntime:|\bE(?:\/|\s+)ReactNativeJS:/;

function fail(message) {
  throw new Error(message);
}

function parseArgs(args) {
  const result = { checkProfile: false, apkPath: null };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--check-profile') {
      result.checkProfile = true;
    } else if (args[index] === '--apk' && args[index + 1]) {
      result.apkPath = path.resolve(args[++index]);
    } else if (args[index] === '--help' || args[index] === '-h') {
      console.log(
        'Usage:\n' +
          '  yarn workspace mobile smoke:android-startup --check-profile\n' +
          '  yarn workspace mobile smoke:android-startup --apk <android-smoke.apk>\n\n' +
          'Build the APK with: eas build --platform android --profile android-smoke\n' +
          'The launch test clears Reel-Smart app data on the selected Android emulator.'
      );
      process.exit(0);
    } else {
      fail(`unknown or incomplete argument: ${args[index]}`);
    }
  }
  return result;
}

function checkProfile() {
  const eas = JSON.parse(readFileSync(path.join(mobileDirectory, 'eas.json'), 'utf8'));
  const profile = eas.build?.['android-smoke'];
  const productionProfile = eas.build?.production;
  const appConfig = require(path.join(mobileDirectory, 'app.config.js'));
  const mobilePackage = JSON.parse(
    readFileSync(path.join(mobileDirectory, 'package.json'), 'utf8')
  );

  assert.ok(profile, 'eas.json must define the android-smoke build profile.');
  assert.ok(productionProfile, 'eas.json must define the production build profile.');
  assert.equal(profile.extends, 'production', 'android-smoke must extend production.');
  assert.equal(profile.distribution, 'internal', 'android-smoke must not target store release.');
  assert.equal(profile.autoIncrement, false, 'android-smoke must not increment the release version.');
  assert.equal(
    profile.platform ?? productionProfile.platform,
    'android',
    'android-smoke must build Android.'
  );
  assert.equal(profile.android?.buildType, 'apk', 'android-smoke must produce an installable APK.');
  assert.equal(
    profile.android?.applicationId ??
      productionProfile.android?.applicationId ??
      appConfig.android?.package,
    packageName,
    'android-smoke must use the app package ID.'
  );
  assert.equal(
    productionProfile.android?.applicationId,
    packageName,
    'the inherited production profile must use the app package ID.'
  );
  assert.equal(
    appConfig.android?.package,
    packageName,
    'the resolved Android app package must match the smoke-test package.'
  );
  assert.equal(
    profile.env?.EXPO_PUBLIC_APP_ENV,
    'PRODUCTION',
    'android-smoke must use production Metro resolution.'
  );
  assert.equal(
    profile.env?.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK,
    'true',
    'android-smoke must explicitly opt into the native RevenueCat SDK.'
  );
  assert.equal(
    mobilePackage.dependencies?.['react-native-purchases'],
    '10.16.0',
    'the native RevenueCat package must be a mobile app dependency.'
  );

  const previousAppEnvironment = process.env.EXPO_PUBLIC_APP_ENV;
  const previousNativeSdkFlag = process.env.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK;
  process.env.EXPO_PUBLIC_APP_ENV = profile.env.EXPO_PUBLIC_APP_ENV;
  process.env.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK =
    profile.env.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK;
  try {
    const metroConfig = require(path.join(mobileDirectory, 'metro.config.js'));
    const resolution = metroConfig.resolver.resolveRequest(
      {
        originModulePath: path.join(mobileDirectory, 'src/app/_layout.tsx'),
        resolveRequest: (_context, moduleName) => ({
          type: 'sourceFile',
          filePath: `native-package:${moduleName}`,
        }),
      },
      'react-native-purchases',
      'android'
    );
    assert.equal(
      resolution.filePath,
      'native-package:react-native-purchases',
      'Metro must resolve the real native RevenueCat package, not its preview stub.'
    );
  } finally {
    if (previousAppEnvironment === undefined) delete process.env.EXPO_PUBLIC_APP_ENV;
    else process.env.EXPO_PUBLIC_APP_ENV = previousAppEnvironment;
    if (previousNativeSdkFlag === undefined) {
      delete process.env.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK;
    } else {
      process.env.EXPO_PUBLIC_REVENUE_CAT_NATIVE_SDK = previousNativeSdkFlag;
    }
  }

  console.log(
    'Profile verified: android-smoke is production-based, builds an APK, and resolves the native RevenueCat SDK.'
  );
}

function adb(args, options = {}) {
  return execFileSync('adb', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 15_000,
    ...options,
  });
}

function chooseEmulator() {
  const output = adb(['devices']);
  const online = output
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter(([serial, state]) => serial && state === 'device')
    .map(([serial]) => serial);
  const selected = process.env.ANDROID_SERIAL;

  if (selected && !online.includes(selected)) {
    fail(`ANDROID_SERIAL=${selected} is not an online adb device.`);
  }
  const candidates = selected ? [selected] : online;
  if (candidates.length !== 1) {
    fail(
      candidates.length === 0
        ? 'no online Android emulator found; start one and retry.'
        : `multiple Android devices are online (${candidates.join(', ')}); set ANDROID_SERIAL.`
    );
  }
  if (!candidates[0].startsWith('emulator-')) {
    fail('this test clears app data and only runs on an Android emulator, not a physical device.');
  }
  return candidates[0];
}

function readUiHierarchy(serial) {
  adb(
    ['-s', serial, 'shell', 'uiautomator', 'dump', '/sdcard/reel-smart-window.xml'],
    { timeout: 10_000 }
  );
  return adb(['-s', serial, 'shell', 'cat', '/sdcard/reel-smart-window.xml'], {
    timeout: 10_000,
  });
}

async function wait(milliseconds) {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function smokeTest(apkPath) {
  if (!existsSync(apkPath) || !apkPath.toLowerCase().endsWith('.apk')) {
    fail(`APK does not exist or is not an .apk file: ${apkPath}`);
  }

  const serial = chooseEmulator();
  console.log(`Installing ${path.basename(apkPath)} on ${serial}…`);
  adb(['-s', serial, 'install', '-r', apkPath]);
  adb(['-s', serial, 'shell', 'pm', 'clear', packageName]);
  adb(['-s', serial, 'logcat', '-c']);

  const logcatPath = path.join(tmpdir(), `reel-smart-android-startup-${process.pid}.log`);
  const logcatFile = createWriteStream(logcatPath);
  let logOutput = '';
  const logcat = spawn('adb', ['-s', serial, 'logcat', '-v', 'threadtime'], {
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  logcat.stdout.on('data', (chunk) => {
    const text = chunk.toString();
    logOutput += text;
    if (logOutput.length > 2_000_000) logOutput = logOutput.slice(-1_000_000);
    logcatFile.write(text);
  });

  const stopLogcat = () => {
    logcat.kill('SIGTERM');
    logcatFile.end();
  };

  try {
    adb([
      '-s',
      serial,
      'shell',
      'monkey',
      '-p',
      packageName,
      '-c',
      'android.intent.category.LAUNCHER',
      '1',
    ]);

    const startTime = Date.now();
    let renderedAt = null;
    while (Date.now() - startTime < startupTimeoutMs) {
      const errorLine = logOutput.split('\n').find((line) => logcatError.test(line));
      if (errorLine) {
        fail(`Android reported a startup error: ${errorLine}\nFull log: ${logcatPath}`);
      }

      try {
        const hierarchy = readUiHierarchy(serial);
        if (hierarchy.includes(firstScreenText)) {
          if (renderedAt === null) {
            renderedAt = Date.now();
            console.log('First-run onboarding screen rendered; checking launch stability…');
          } else if (Date.now() - renderedAt >= stabilityWindowMs) {
            console.log(`Android startup smoke check passed. Logcat: ${logcatPath}`);
            return;
          }
        } else {
          renderedAt = null;
        }
      } catch {
        // The UI hierarchy may not be ready until Android has opened the app.
      }

      await wait(pollIntervalMs);
    }

    fail(
      `the first-run onboarding screen did not render within ${startupTimeoutMs / 1000} seconds.\n` +
        `Last logcat output:\n${logOutput.slice(-12_000)}\nFull log: ${logcatPath}`
    );
  } finally {
    stopLogcat();
  }
}

try {
  const options = parseArgs(process.argv.slice(2));
  checkProfile();
  if (!options.checkProfile) {
    if (!options.apkPath) fail('provide --apk <path> or run with --check-profile.');
    await smokeTest(options.apkPath);
  }
} catch (error) {
  console.error(
    `Android startup smoke check failed: ${error instanceof Error ? error.message : String(error)}`
  );
  process.exitCode = 1;
}
