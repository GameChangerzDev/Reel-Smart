import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const mobileDirectory = path.resolve(scriptDirectory, '..');
const packageName = 'com.createinc.a0d94811d4bed4c27812aa3eee4f367d1';
const startupTimeoutMs = 75_000;
const stabilityWindowMs = 8_000;
const pollIntervalMs = 2_000;
const firstScreenText = "Let's Go";
const onboardingSkipText = 'Skip';
const homeScreenText = 'Quick Access';
const mapTabText = 'Map';
const mapScreenText = 'Fishing Map';
const mapTargetLabel = 'Standard map';
const mapSectionText = 'Your Fishing Spots';
const homeGreetingPattern = /\bGood (?:Morning|Afternoon|Evening)\b/;
const logcatError =
  /\bFATAL EXCEPTION\b|\bE(?:\/|\s+)AndroidRuntime:|\bE(?:\/|\s+)ReactNativeJS:/;

function isValidBuildId(buildId) {
  return typeof buildId === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(buildId);
}

function redactSensitiveText(value) {
  return String(value)
    .replace(/\bAIza[0-9A-Za-z_-]{35}\b/g, '[REDACTED_MAPS_KEY]')
    .replace(/https?:\/\/[^\s"'<>]+/gi, '[REDACTED_URL]');
}

function fail(message) {
  throw new Error(redactSensitiveText(message));
}

function parseArgs(args) {
  const result = {
    checkProfile: false,
    offline: false,
    authRestore: false,
    apkPath: null,
    buildId: process.env.EAS_BUILD_ID ?? null,
  };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--check-profile') {
      result.checkProfile = true;
    } else if (args[index] === '--offline') {
      result.offline = true;
    } else if (args[index] === '--auth-restore') {
      result.authRestore = true;
    } else if (args[index] === '--apk' && args[index + 1]) {
      const input = args[++index];
      if (/^https?:\/\//i.test(input)) {
        fail('--apk must be a local APK path, not a download URL.');
      }
      result.apkPath = path.resolve(input);
    } else if (args[index] === '--build-id' && args[index + 1]) {
      result.buildId = args[++index];
    } else if (args[index] === '--help' || args[index] === '-h') {
      console.log(
        'Usage:\n' +
          '  yarn workspace mobile smoke:android-startup --check-profile\n' +
          '  yarn workspace mobile smoke:android-startup --apk <android-smoke.apk> --build-id <eas-build-id> [--offline]\n\n' +
          '  yarn workspace mobile smoke:android-startup --apk <android-smoke.apk> --build-id <eas-build-id> --auth-restore\n\n' +
          'Build the APK with: eas build --platform android --profile android-smoke\n' +
          'The standard launch test clears app data and only runs on an emulator.\n' +
          'The build ID may also be supplied through EAS_BUILD_ID.\n' +
          '--offline disables emulator networking during the first-screen startup check.\n' +
          '--auth-restore preserves app data, allows a physical Android device, and verifies saved sign-in after a cold relaunch.'
      );
      process.exit(0);
    } else {
      fail(`unknown or incomplete argument: ${args[index]}`);
    }
  }
  if (result.authRestore && result.offline) {
    fail('--auth-restore cannot be combined with --offline because sign-in requires network access.');
  }
  return result;
}

function checkProfile({ requireMapUnlock = true } = {}) {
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
  // EAS selects the target platform with `--platform`; the installable APK
  // build type is the profile-level check that this smoke build targets Android.
  assert.equal(profile.android?.buildType, 'apk', 'android-smoke must produce an installable APK.');
  assert.equal(
    profile.android?.applicationId ??
      productionProfile.android?.applicationId ??
      appConfig.android?.package,
    packageName,
    'android-smoke must use the app package ID.'
  );
  assert.equal(
    productionProfile.android?.applicationId ?? appConfig.android?.package,
    packageName,
    'the production profile or Expo app config must use the app package ID.'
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
  if (requireMapUnlock) {
    assert.equal(
      profile.env?.EXPO_PUBLIC_FORCE_PRO,
      'true',
      'android-smoke must unlock the map for the tile smoke check.'
    );
  }
  assert.equal(
    mobilePackage.dependencies?.['react-native-purchases'],
    '10.16.2',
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
    'Profile verified: android-smoke builds an internal APK, unlocks the Standard map for tile checks, and resolves the native RevenueCat SDK.'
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

function getAirplaneMode(serial) {
  const value = adb([
    '-s',
    serial,
    'shell',
    'settings',
    'get',
    'global',
    'airplane_mode_on',
  ]).trim();
  if (value !== '0' && value !== '1') {
    fail(`could not determine the emulator's airplane mode state (received "${value}").`);
  }
  return value === '1';
}

function setAirplaneMode(serial, enabled) {
  adb([
    '-s',
    serial,
    'shell',
    'settings',
    'put',
    'global',
    'airplane_mode_on',
    enabled ? '1' : '0',
  ]);
  adb([
    '-s',
    serial,
    'shell',
    'am',
    'broadcast',
    '-a',
    'android.intent.action.AIRPLANE_MODE',
    '--ez',
    'state',
    String(enabled),
  ]);
  assert.equal(
    getAirplaneMode(serial),
    enabled,
    `failed to ${enabled ? 'enable' : 'disable'} emulator airplane mode.`
  );
}

function chooseEmulator({ allowPhysical = false } = {}) {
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
        ? 'no online Android device found; connect one and retry.'
        : `multiple Android devices are online (${candidates.join(', ')}); set ANDROID_SERIAL.`
    );
  }
  if (!allowPhysical && !candidates[0].startsWith('emulator-')) {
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

function boundsForText(hierarchy, expectedText) {
  const bounds = boundsForAccessibleText(hierarchy, expectedText);
  if (!bounds) return null;
  return {
    x: Math.round((bounds.left + bounds.right) / 2),
    y: Math.round((bounds.top + bounds.bottom) / 2),
  };
}

function boundsForAccessibleText(hierarchy, expectedText) {
  for (const match of hierarchy.matchAll(/<node\b[^>]*>/g)) {
    const node = match[0];
    const text = node.match(/\btext="([^"]*)"/)?.[1];
    const contentDescription = node.match(/\bcontent-desc="([^"]*)"/)?.[1];
    if (
      text !== expectedText &&
      contentDescription !== expectedText &&
      !contentDescription?.startsWith(`${expectedText},`)
    ) {
      continue;
    }

    const bounds = node.match(/\bbounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if (!bounds) continue;
    const [left, top, right, bottom] = bounds.slice(1).map(Number);
    return { left, top, right, bottom };
  }
  return null;
}

async function wait(milliseconds) {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function checkForStartupError(logOutput, logcatPath) {
  const errorLine = logOutput.split('\n').find((line) => logcatError.test(line));
  if (errorLine) {
    fail(`Android reported a startup error. Full redacted log: ${logcatPath}`);
  }
}

async function waitForScreen({
  serial,
  logOutput,
  logcatPath,
  label,
  isVisible,
  timeoutMs = startupTimeoutMs,
}) {
  const startTime = Date.now();
  let renderedAt = null;
  while (Date.now() - startTime < timeoutMs) {
    checkForStartupError(logOutput(), logcatPath);

    try {
      const hierarchy = readUiHierarchy(serial);
      if (isVisible(hierarchy)) {
        if (renderedAt === null) {
          renderedAt = Date.now();
          console.log(`${label} rendered; checking launch stability…`);
        } else if (Date.now() - renderedAt >= stabilityWindowMs) {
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
    `${label} did not render within ${timeoutMs / 1000} seconds.\n` +
      `Last logcat output:\n${logOutput().slice(-12_000)}\nFull log: ${logcatPath}`
  );
}

async function tapText({ serial, logOutput, logcatPath, expectedText }) {
  const startTime = Date.now();
  while (Date.now() - startTime < startupTimeoutMs) {
    checkForStartupError(logOutput(), logcatPath);
    try {
      const bounds = boundsForText(readUiHierarchy(serial), expectedText);
      if (bounds) {
        adb(['-s', serial, 'shell', 'input', 'tap', String(bounds.x), String(bounds.y)]);
        return;
      }
    } catch {
      // Retry while the onboarding screen is settling.
    }
    await wait(pollIntervalMs);
  }
  fail(
    `Could not find the "${expectedText}" control.\n` +
      `Last logcat output:\n${logOutput().slice(-12_000)}\nFull log: ${logcatPath}`
  );
}

function getScreenMetrics(serial) {
  const sizeOutput = adb(['-s', serial, 'shell', 'wm', 'size']);
  const densityOutput = adb(['-s', serial, 'shell', 'wm', 'density']);
  const sizeMatches = [...sizeOutput.matchAll(/(\d+)x(\d+)/g)];
  const densityMatches = [...densityOutput.matchAll(/density:\s*(\d+)/gi)];
  const size = sizeMatches.at(-1);
  const density = densityMatches.at(-1);
  if (!size || !density) fail('could not determine Android screen dimensions.');
  return {
    width: Number(size[1]),
    height: Number(size[2]),
    density: Number(density[1]),
  };
}

async function scrollMapIntoView({ serial, logOutput, logcatPath }) {
  const { width, height, density } = getScreenMetrics(serial);
  const visibleTop = Math.round((24 * density) / 160);
  const visibleBottom = height - Math.round((72 * density) / 160);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    checkForStartupError(logOutput(), logcatPath);
    let hierarchy = '';
    try {
      hierarchy = readUiHierarchy(serial);
    } catch {
      // Let the screen settle before retrying.
    }
    const mapBounds = boundsForAccessibleText(hierarchy, mapTargetLabel);
    if (
      mapBounds &&
      mapBounds.top >= visibleTop &&
      mapBounds.bottom <= visibleBottom &&
      mapBounds.right - mapBounds.left >= Math.round((200 * density) / 160)
    ) {
      return mapBounds;
    }
    const heading = boundsForAccessibleText(hierarchy, mapSectionText);
    const startY = Math.round(height * 0.78);
    const endY = Math.round(height * (heading && heading.top < height * 0.2 ? 0.62 : 0.35));
    adb([
      '-s',
      serial,
      'shell',
      'input',
      'swipe',
      String(Math.round(width / 2)),
      String(startY),
      String(Math.round(width / 2)),
      String(endY),
      '400',
    ]);
    await wait(700);
  }
  fail(
    `The Standard map surface did not become fully visible.\n` +
      `Last logcat output:\n${logOutput().slice(-12_000)}\nFull log: ${logcatPath}`
  );
}

function decodePng(png) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!png.subarray(0, 8).equals(signature)) fail('Android screenshot was not a PNG image.');

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const imageData = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > png.length) fail('Android screenshot PNG was truncated.');
    if (type === 'IHDR') {
      width = png.readUInt32BE(dataStart);
      height = png.readUInt32BE(dataStart + 4);
      bitDepth = png[dataStart + 8];
      colorType = png[dataStart + 9];
      if (png[dataStart + 12] !== 0) fail('interlaced Android screenshots are unsupported.');
    } else if (type === 'IDAT') {
      imageData.push(png.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!width || !height || bitDepth !== 8 || !channels || imageData.length === 0) {
    fail('Android screenshot uses an unsupported PNG format.');
  }
  const stride = width * channels;
  const compressedPixels = inflateSync(Buffer.concat(imageData));
  if (compressedPixels.length < height * (stride + 1)) {
    fail('Android screenshot PNG did not contain all pixel rows.');
  }
  const pixels = Buffer.alloc(height * stride);
  let sourceOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = compressedPixels[sourceOffset++];
    const rowStart = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const raw = compressedPixels[sourceOffset++];
      const left = x >= channels ? pixels[rowStart + x - channels] : 0;
      const above = y > 0 ? pixels[rowStart - stride + x] : 0;
      const upperLeft = y > 0 && x >= channels ? pixels[rowStart - stride + x - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = above;
      else if (filter === 3) predictor = Math.floor((left + above) / 2);
      else if (filter === 4) predictor = paethPredictor(left, above, upperLeft);
      else if (filter !== 0) fail(`Android screenshot uses unsupported PNG filter ${filter}.`);
      pixels[rowStart + x] = (raw + predictor) & 0xff;
    }
  }
  return { width, height, channels, stride, pixels };
}

function paethPredictor(left, above, upperLeft) {
  const estimate = left + above - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const aboveDistance = Math.abs(estimate - above);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= aboveDistance && leftDistance <= upperLeftDistance) return left;
  return aboveDistance <= upperLeftDistance ? above : upperLeft;
}

function analyzeMapTiles(png, bounds) {
  const image = decodePng(png);
  const left = Math.max(0, bounds.left + Math.round((bounds.right - bounds.left) * 0.15));
  const right = Math.min(image.width, bounds.right - Math.round((bounds.right - bounds.left) * 0.15));
  const top = Math.max(0, bounds.top + Math.round((bounds.bottom - bounds.top) * 0.18));
  const bottom = Math.min(
    image.height,
    bounds.bottom - Math.round((bounds.bottom - bounds.top) * 0.2)
  );
  if (right <= left || bottom <= top) fail('the visible Standard map crop was empty.');

  const stepX = Math.max(2, Math.floor((right - left) / 70));
  const stepY = Math.max(2, Math.floor((bottom - top) / 50));
  const colorBuckets = new Set();
  let luminanceSum = 0;
  let luminanceSquaredSum = 0;
  let sampleCount = 0;
  for (let y = top; y < bottom; y += stepY) {
    for (let x = left; x < right; x += stepX) {
      const index = y * image.stride + x * image.channels;
      const red = image.pixels[index];
      const green = image.pixels[index + 1];
      const blue = image.pixels[index + 2];
      const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      colorBuckets.add(`${red >> 5},${green >> 5},${blue >> 5}`);
      luminanceSum += luminance;
      luminanceSquaredSum += luminance * luminance;
      sampleCount += 1;
    }
  }
  const luminanceVariance = Math.max(
    0,
    luminanceSquaredSum / sampleCount - (luminanceSum / sampleCount) ** 2
  );
  return {
    loaded: colorBuckets.size >= 5 && Math.sqrt(luminanceVariance) >= 8,
    distinctColorBuckets: colorBuckets.size,
    luminanceDeviation: Math.sqrt(luminanceVariance),
  };
}

function captureScreenshot(serial) {
  return execFileSync('adb', ['-s', serial, 'exec-out', 'screencap', '-p'], {
    encoding: 'buffer',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 15_000,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function isHomeScreen(hierarchy) {
  return hierarchy.includes(homeScreenText) && homeGreetingPattern.test(hierarchy);
}

function isSignedInProfile(hierarchy) {
  return hierarchy.includes('Log Out');
}

async function smokeTest(apkPath, { offline, authRestore, buildId }) {
  if (!isValidBuildId(buildId)) {
    fail('provide a valid EAS build ID with --build-id or EAS_BUILD_ID.');
  }
  if (!existsSync(apkPath) || !apkPath.toLowerCase().endsWith('.apk')) {
    fail('APK does not exist or is not a local .apk file.');
  }

  const serial = chooseEmulator({ allowPhysical: authRestore });
  console.log('Installing internal APK on the selected emulator…');
  adb(['-s', serial, 'install', '-r', apkPath]);
  if (!authRestore) {
    adb(['-s', serial, 'shell', 'pm', 'clear', packageName]);
  } else {
    console.log('Preserving app data so the saved sign-in can be tested.');
  }
  adb(['-s', serial, 'logcat', '-c']);

  const previousAirplaneMode = offline ? getAirplaneMode(serial) : null;
  const logcatPath = path.join(tmpdir(), `reel-smart-android-startup-${process.pid}.log`);
  const logcatFile = createWriteStream(logcatPath);
  let logOutput = '';
  let logcatPending = '';
  const logcat = spawn('adb', ['-s', serial, 'logcat', '-v', 'threadtime'], {
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const appendRedactedLog = (text) => {
    const safeText = redactSensitiveText(text);
    logOutput += safeText;
    if (logOutput.length > 2_000_000) logOutput = logOutput.slice(-1_000_000);
    logcatFile.write(safeText);
  };
  logcat.stdout.on('data', (chunk) => {
    logcatPending += chunk.toString();
    const lines = logcatPending.split('\n');
    logcatPending = lines.pop() ?? '';
    for (const line of lines) appendRedactedLog(`${line}\n`);
    if (logcatPending.length > 100_000) {
      appendRedactedLog(`${logcatPending.slice(0, -10_000)}\n`);
      logcatPending = logcatPending.slice(-10_000);
    }
  });

  const stopLogcat = () => {
    logcat.kill('SIGTERM');
    if (logcatPending) appendRedactedLog(logcatPending);
    logcatFile.end();
  };

  try {
    if (offline && !previousAirplaneMode) {
      // Run only the first-screen check offline; the normal smoke flow below
      // also covers navigation and returning-user behavior, which may need APIs.
      setAirplaneMode(serial, true);
      console.log('Emulator networking disabled for the RevenueCat-offline check.');
    }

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

    await waitForScreen({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      label: 'First-run onboarding screen',
      isVisible: (hierarchy) => hierarchy.includes(firstScreenText),
    });

    if (offline) {
      checkForStartupError(logOutput(), logcatPath);
      console.log(
        `Offline Android startup smoke check passed: the first screen rendered without a fatal startup error. ` +
          `Build ID: ${buildId}. Logcat (redacted): ${logcatPath}`
      );
      return;
    }

    if (authRestore) {
      await waitForScreen({
        serial,
        logOutput: () => logOutput,
        logcatPath,
        label: 'Home before sign-in',
        isVisible: (hierarchy) =>
          hierarchy.includes(firstScreenText) || isHomeScreen(hierarchy),
      });

      let hierarchy = readUiHierarchy(serial);
      if (hierarchy.includes(firstScreenText)) {
        await tapText({
          serial,
          logOutput: () => logOutput,
          logcatPath,
          expectedText: onboardingSkipText,
        });
        await waitForScreen({
          serial,
          logOutput: () => logOutput,
          logcatPath,
          label: 'Home before sign-in',
          isVisible: isHomeScreen,
        });
      }

      await tapText({
        serial,
        logOutput: () => logOutput,
        logcatPath,
        expectedText: 'My Profile',
      });
      await waitForScreen({
        serial,
        logOutput: () => logOutput,
        logcatPath,
        label: 'Profile sign-in controls',
        isVisible: (screen) => isSignedInProfile(screen) || screen.includes('Sign In'),
      });

      hierarchy = readUiHierarchy(serial);
      if (!isSignedInProfile(hierarchy)) {
        await tapText({
          serial,
          logOutput: () => logOutput,
          logcatPath,
          expectedText: 'Sign In',
        });
        console.log(
          'Complete sign-in on the emulator. The test will continue when the signed-in profile appears.'
        );
        await waitForScreen({
          serial,
          logOutput: () => logOutput,
          logcatPath,
          label: 'Authenticated profile before cold relaunch',
          isVisible: isSignedInProfile,
          timeoutMs: 5 * 60_000,
        });
      }

      checkForStartupError(logOutput, logcatPath);
      adb(['-s', serial, 'shell', 'am', 'force-stop', packageName]);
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
      await waitForScreen({
        serial,
        logOutput: () => logOutput,
        logcatPath,
        label: 'Home after authenticated cold relaunch',
        isVisible: isHomeScreen,
      });
      await tapText({
        serial,
        logOutput: () => logOutput,
        logcatPath,
        expectedText: 'My Profile',
      });
      await waitForScreen({
        serial,
        logOutput: () => logOutput,
        logcatPath,
        label: 'Authenticated profile after cold relaunch',
        isVisible: isSignedInProfile,
      });
      checkForStartupError(logOutput, logcatPath);
      console.log(
        `Android authenticated-session restore check passed: sign-in remained available after a cold relaunch, and Home rendered. ` +
          `Build ID: ${buildId}. Logcat (redacted): ${logcatPath}`
      );
      return;
    }

    await tapText({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      expectedText: onboardingSkipText,
    });
    await waitForScreen({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      label: 'Home after saving onboarding',
      isVisible: isHomeScreen,
    });

    await tapText({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      expectedText: mapTabText,
    });
    await waitForScreen({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      label: 'Fishing Map screen',
      isVisible: (hierarchy) => hierarchy.includes(mapScreenText),
    });

    const mapBounds = await scrollMapIntoView({
      serial,
      logOutput: () => logOutput,
      logcatPath,
    });
    await wait(10_000);
    checkForStartupError(logOutput, logcatPath);
    const mapResult = analyzeMapTiles(captureScreenshot(serial), mapBounds);
    if (!mapResult.loaded) {
      fail(
        `Standard map base tiles appear blank (color buckets: ${mapResult.distinctColorBuckets}, ` +
          `luminance deviation: ${mapResult.luminanceDeviation.toFixed(1)}).\n` +
          `Build ID: ${buildId}\nFull redacted log: ${logcatPath}`
      );
    }

    await tapText({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      expectedText: 'Home',
    });
    await waitForScreen({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      label: 'Home before returning-user relaunch',
      isVisible: isHomeScreen,
    });

    // A cold relaunch with the onboarding flag still saved exercises the
    // returning-user route, rather than merely checking navigation in-session.
    adb(['-s', serial, 'shell', 'am', 'force-stop', packageName]);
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
    await waitForScreen({
      serial,
      logOutput: () => logOutput,
      logcatPath,
      label: 'Returning-user Home screen',
      isVisible: isHomeScreen,
    });
    checkForStartupError(logOutput, logcatPath);
    console.log(
      `Android map smoke check passed: Standard base tiles rendered; ` +
        `first-run and returning-user startup passed. Build ID: ${buildId}. ` +
        `Logcat (redacted): ${logcatPath}`
    );
  } finally {
    try {
      if (offline && previousAirplaneMode !== null) {
        setAirplaneMode(serial, previousAirplaneMode);
      }
    } finally {
      stopLogcat();
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let runBuildId = null;
  try {
    const options = parseArgs(process.argv.slice(2));
    runBuildId = isValidBuildId(options.buildId) ? options.buildId : null;
    checkProfile({ requireMapUnlock: !options.authRestore });
    if (!options.checkProfile) {
      if (!options.apkPath) fail('provide --apk <path> or run with --check-profile.');
      if (runBuildId) console.log(`Android smoke build ID: ${runBuildId}`);
      await smokeTest(options.apkPath, options);
    }
  } catch (error) {
    const buildIdSuffix = runBuildId ? ` Build ID: ${runBuildId}.` : '';
    console.error(
      `Android startup smoke check failed:${buildIdSuffix} ` +
        redactSensitiveText(error instanceof Error ? error.message : String(error))
    );
    process.exitCode = 1;
  }
}

export { analyzeMapTiles, isHomeScreen, isSignedInProfile, redactSensitiveText };
