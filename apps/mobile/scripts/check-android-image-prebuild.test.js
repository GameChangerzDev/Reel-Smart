const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const mobileRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(mobileRoot, '../..');
const expoCli = path.join(repositoryRoot, 'node_modules', 'expo', 'bin', 'cli');
const mapsTestKey = 'test-google-maps-key-not-a-credential';

function copyFixtureFiles(fixtureRoot) {
  for (const file of ['app.config.js', 'app.json', 'package.json', 'proguard-rules.pro']) {
    fs.copyFileSync(path.join(mobileRoot, file), path.join(fixtureRoot, file));
  }

  fs.cpSync(path.join(mobileRoot, 'assets', 'images'), path.join(fixtureRoot, 'assets', 'images'), {
    recursive: true,
  });
  fs.cpSync(path.join(mobileRoot, 'plugins'), path.join(fixtureRoot, 'plugins'), {
    recursive: true,
  });
  fs.symlinkSync(path.join(repositoryRoot, 'node_modules'), path.join(fixtureRoot, 'node_modules'), 'dir');
}

function assertGeneratedImage(filePath, imageName) {
  assert.ok(fs.existsSync(filePath), `${imageName} was not generated at ${filePath}`);
  assert.ok(fs.statSync(filePath).size > 0, `${imageName} is empty at ${filePath}`);
}

test(
  'Android prebuild includes app images and the configured Google Maps API key',
  { timeout: 300_000 },
  (t) => {
    const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-smart-android-image-prebuild-'));
    t.after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

    copyFixtureFiles(fixtureRoot);

    const result = spawnSync(
      process.execPath,
      [expoCli, 'prebuild', '--platform', 'android', '--no-install', '--clean'],
      {
        cwd: fixtureRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          APP_VARIANT: 'production',
          CI: '1',
          EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsTestKey,
        },
        maxBuffer: 10 * 1024 * 1024,
        timeout: 300_000,
      },
    );

    assert.ifError(result.error);
    assert.equal(
      result.status,
      0,
      `Expo Android prebuild failed:\n${result.stdout}\n${result.stderr}`,
    );

    const resources = path.join(fixtureRoot, 'android', 'app', 'src', 'main', 'res');
    assertGeneratedImage(
      path.join(resources, 'mipmap-mdpi', 'ic_launcher.webp'),
      'Launcher icon',
    );

    const adaptiveIconXml = path.join(resources, 'mipmap-anydpi-v26', 'ic_launcher.xml');
    assertGeneratedImage(adaptiveIconXml, 'Adaptive icon definition');
    assert.match(
      fs.readFileSync(adaptiveIconXml, 'utf8'),
      /ic_launcher_foreground/,
      'Adaptive icon definition does not reference its generated foreground image',
    );
    assertGeneratedImage(
      path.join(resources, 'mipmap-mdpi', 'ic_launcher_foreground.webp'),
      'Adaptive icon foreground',
    );

    assertGeneratedImage(
      path.join(resources, 'drawable-mdpi', 'splashscreen_logo.png'),
      'Splash image',
    );

    const manifestPath = path.join(
      fixtureRoot,
      'android',
      'app',
      'src',
      'main',
      'AndroidManifest.xml',
    );
    const manifest = fs.readFileSync(manifestPath, 'utf8');
    assert.match(
      manifest,
      /android:name="com\.google\.android\.geo\.API_KEY"/,
      'Google Maps API key metadata is missing from the Android manifest',
    );
    assert.match(
      manifest,
      new RegExp(`android:value="${mapsTestKey}"`),
      'Android manifest does not contain the configured Google Maps API key',
    );
  },
);
