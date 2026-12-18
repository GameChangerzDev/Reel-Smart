const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const { validateEasAndroidApplicationIds } = require('./check-android-config');

const mobileRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(mobileRoot, '../..');
const androidPackage = 'com.example.reelsmart';
const mapsKey = 'maps-key-must-never-appear-in-errors';
const appConfig = require('../app.config.js');

test('Android App Links verify each production web host separately', () => {
  const filters = appConfig.android.intentFilters.filter((filter) => filter.autoVerify);
  const hosts = filters
    .map((filter) => filter.data.find((entry) => entry.host)?.host)
    .sort();

  assert.deepEqual(hosts, ['login.reel-smart.com', 'reel-smart.com']);
  for (const filter of filters) {
    assert.ok(filter.data.some((entry) => entry.scheme === 'https'));
    assert.ok(filter.data.some((entry) => entry.scheme === 'http'));
    assert.deepEqual(filter.category.sort(), ['BROWSABLE', 'DEFAULT']);
  }
});

test('Digital Asset Links associates the Play-signed Android app with production domains', () => {
  const assetLinksPath = path.join(
    repositoryRoot,
    'apps',
    'web',
    'public',
    '.well-known',
    'assetlinks.json'
  );
  const statements = JSON.parse(fs.readFileSync(assetLinksPath, 'utf8'));
  const appStatement = statements.find(
    (statement) => statement.target?.package_name === appConfig.android.package
  );

  assert.ok(appStatement, 'the Android app package is associated');
  assert.ok(appStatement.relation.includes('delegate_permission/common.handle_all_urls'));
  assert.deepEqual(appStatement.target.sha256_cert_fingerprints, [
    '07:73:01:88:6D:EB:5D:A4:72:10:E3:B7:83:77:16:10:B3:39:73:C8:F7:8E:EC:0C:50:03:05:7D:FB:2E:07:29',
    '48:62:BD:BB:63:96:D6:97:73:02:72:92:4E:D3:8D:AD:A7:AF:0A:2B:00:D0:EB:9B:4E:E5:DA:1F:9D:63:AC:3B',
  ]);
});

test('accepts matching Android application IDs in build and submit profiles', () => {
  const easConfig = {
    build: {
      development: { android: { applicationId: androidPackage } },
      production: { android: { applicationId: androidPackage } },
    },
    submit: {
      production: { android: { applicationId: androidPackage } },
    },
  };

  assert.doesNotThrow(() => validateEasAndroidApplicationIds(easConfig, androidPackage));
});

test('accepts application IDs inherited by build and submit profiles', () => {
  const easConfig = {
    build: {
      shared: { android: { applicationId: androidPackage } },
      production: { extends: 'shared' },
      preview: { extends: 'production' },
    },
    submit: {
      shared: { android: { applicationId: androidPackage } },
      production: { extends: 'shared' },
    },
  };

  assert.doesNotThrow(() => validateEasAndroidApplicationIds(easConfig, androidPackage));
});

for (const sectionName of ['build', 'submit']) {
  test(`identifies a mismatched ${sectionName} profile without exposing the Maps key`, () => {
    const profileName = `${sectionName}-release`;
    const easConfig = {
      googleMapsApiKey: mapsKey,
      [sectionName]: {
        [profileName]: { android: { applicationId: 'com.example.other' } },
      },
    };

    assert.throws(
      () => validateEasAndroidApplicationIds(easConfig, androidPackage),
      (error) => {
        assert.match(error.message, new RegExp(`${sectionName} profile "${profileName}"`));
        assert.doesNotMatch(error.message, new RegExp(mapsKey));
        return true;
      }
    );
  });
}

test('reports the profile whose inherited Android application ID mismatches', () => {
  const easConfig = {
    build: {
      production: { extends: 'shared' },
      shared: { android: { applicationId: 'com.example.other' } },
    },
  };

  assert.throws(
    () => validateEasAndroidApplicationIds(easConfig, androidPackage),
    /build profile "production"/
  );
});

test('configured EAS pre-install hook rejects mismatched Android IDs before compilation', (t) => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'android-config-pre-install-'));
  t.after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

  const fixtureMobileRoot = path.join(fixtureRoot, 'apps', 'mobile');
  const fixtureScriptsRoot = path.join(fixtureMobileRoot, 'scripts');
  const fixtureAssetsRoot = path.join(fixtureMobileRoot, 'assets', 'images');
  const shimRoot = path.join(fixtureRoot, 'bin');
  fs.mkdirSync(fixtureScriptsRoot, { recursive: true });
  fs.mkdirSync(fixtureAssetsRoot, { recursive: true });
  fs.mkdirSync(shimRoot, { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, 'deliverables'), { recursive: true });

  for (const file of ['package.json', 'app.config.js']) {
    fs.copyFileSync(path.join(mobileRoot, file), path.join(fixtureMobileRoot, file));
  }
  for (const file of ['check-app-images.js', 'check-android-config.js']) {
    fs.copyFileSync(path.join(__dirname, file), path.join(fixtureScriptsRoot, file));
  }
  for (const file of ['icon.png', 'adaptive-icon-foreground.png', 'splash-icon.png']) {
    fs.copyFileSync(
      path.join(mobileRoot, 'assets', 'images', file),
      path.join(fixtureAssetsRoot, file)
    );
  }
  fs.symlinkSync(
    path.join(repositoryRoot, 'node_modules'),
    path.join(fixtureRoot, 'node_modules'),
    'dir'
  );

  const easConfig = JSON.parse(fs.readFileSync(path.join(mobileRoot, 'eas.json'), 'utf8'));
  easConfig.build['preview-android'].android.applicationId = 'com.example.deliberately_mismatched';
  fs.writeFileSync(path.join(fixtureMobileRoot, 'eas.json'), JSON.stringify(easConfig));

  // EAS runs dependency setup before these checks. Stub only those setup commands
  // so the test can exercise the configured lifecycle without network access.
  for (const command of ['corepack', 'yarn']) {
    const shimPath = path.join(shimRoot, command);
    fs.writeFileSync(shimPath, '#!/bin/sh\nexit 0\n');
    fs.chmodSync(shimPath, 0o755);
  }

  const mobilePackage = JSON.parse(fs.readFileSync(path.join(mobileRoot, 'package.json'), 'utf8'));
  const preInstallScript = mobilePackage.scripts['eas-build-pre-install'];
  assert.ok(preInstallScript, 'the EAS pre-install lifecycle script is configured');
  assert.ok(
    preInstallScript.indexOf('node scripts/check-app-images.js') <
      preInstallScript.indexOf('node scripts/check-android-config.js'),
    'the Android config guard runs after the app image check'
  );
  assert.doesNotMatch(preInstallScript, /\b(?:gradle|expo\s+prebuild|eas\s+build)\b/i);

  const result = spawnSync('sh', ['-c', preInstallScript], {
    cwd: fixtureMobileRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${shimRoot}${path.delimiter}${process.env.PATH}`,
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey,
    },
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 1, output);
  assert.match(
    output,
    /Android build configuration check failed: EAS build profile "preview-android"/
  );
  assert.doesNotMatch(output, new RegExp(mapsKey));
  assert.doesNotMatch(output, /\b(?:gradle|expo\s+prebuild|native compilation)\b/i);
});
