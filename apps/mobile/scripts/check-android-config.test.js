const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const {
  validateEasAndroidApplicationIds,
  validateForcePro,
  validateProductionAppUrl,
  validateProductionPlayStoreApiKey,
} = require('./check-android-config');

const mobileRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(mobileRoot, '../..');
const androidPackage = 'com.example.reelsmart';
const mapsKey = 'maps-key-must-never-appear-in-errors';
const playRevenueCatKey = 'goog_key_must_never_appear_in_errors';

function loadAppConfig(env) {
  const result = spawnSync(
    process.execPath,
    ['-e', 'process.stdout.write(JSON.stringify(require("./app.config.js")))'],
    {
      cwd: mobileRoot,
      encoding: 'utf8',
      env: { ...process.env, ...env },
    }
  );

  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

const appConfig = loadAppConfig({ APP_VARIANT: 'production' });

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

test('production Android build increments beyond the version already on Play', () => {
  const staticConfig = JSON.parse(
    fs.readFileSync(path.join(mobileRoot, 'app.json'), 'utf8'),
  );

  assert.equal(appConfig.android.versionCode, 87);
  assert.equal(staticConfig.expo.android.versionCode, appConfig.android.versionCode);
});

test('Play Store EAS profiles set the production API base URL', () => {
  const easConfig = JSON.parse(fs.readFileSync(path.join(mobileRoot, 'eas.json'), 'utf8'));

  assert.equal(easConfig.build.production.env.EXPO_PUBLIC_APP_URL, 'https://login.reel-smart.com');
  assert.equal(
    easConfig.build['play-store-testing'].env.EXPO_PUBLIC_APP_URL,
    'https://login.reel-smart.com',
  );
});

test('Android config omits and blocks broad media storage permissions in favor of the system photo picker', () => {
  const permissions = appConfig.android.permissions ?? [];
  const blocked = appConfig.android.blockedPermissions ?? [];

  assert.equal(permissions.includes('android.permission.READ_MEDIA_IMAGES'), false);
  assert.equal(permissions.includes('android.permission.READ_MEDIA_VIDEO'), false);
  assert.equal(blocked.includes('android.permission.READ_MEDIA_IMAGES'), true);
  assert.equal(blocked.includes('android.permission.READ_MEDIA_VIDEO'), true);
});

test('Android requests foreground location only and disables background tracking', () => {
  const staticConfig = JSON.parse(
    fs.readFileSync(path.join(mobileRoot, 'app.json'), 'utf8'),
  );
  const permissions = appConfig.android.permissions ?? [];
  const staticPermissions = staticConfig.expo.android.permissions ?? [];
  const locationPlugin = appConfig.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-location',
  );
  const staticLocationPlugin = staticConfig.expo.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-location',
  );

  assert.equal(permissions.includes('android.permission.ACCESS_COARSE_LOCATION'), true);
  assert.equal(permissions.includes('android.permission.ACCESS_FINE_LOCATION'), true);
  assert.equal(permissions.includes('android.permission.ACCESS_BACKGROUND_LOCATION'), false);
  assert.equal(staticPermissions.includes('android.permission.ACCESS_BACKGROUND_LOCATION'), false);
  assert.equal(locationPlugin?.[1]?.isAndroidBackgroundLocationEnabled, false);
  assert.equal(staticLocationPlugin?.[1]?.isAndroidBackgroundLocationEnabled, false);
});

test('Android manifest plugin removes background location injected by dependencies', async () => {
  const withLocationPermissions = require('../plugins/withLocationPermissions');
  const config = withLocationPermissions({
    name: 'test',
    slug: 'test',
    modRequest: { projectRoot: mobileRoot },
  });
  const result = await config.mods.android.manifest({
    ...config,
    modResults: {
      manifest: {
        'uses-permission': [
          { $: { 'android:name': 'android.permission.ACCESS_BACKGROUND_LOCATION' } },
        ],
      },
    },
    modRequest: { projectRoot: mobileRoot, platformProjectRoot: mobileRoot },
  });
  const permissions = result.modResults.manifest['uses-permission'].map(
    (permission) => permission.$['android:name'],
  );

  assert.equal(permissions.includes('android.permission.ACCESS_BACKGROUND_LOCATION'), false);
  assert.equal(permissions.includes('android.permission.ACCESS_COARSE_LOCATION'), true);
  assert.equal(permissions.includes('android.permission.ACCESS_FINE_LOCATION'), true);
});

test('Android development variant installs beside Play without claiming production links', () => {
  const developmentConfig = loadAppConfig({ APP_VARIANT: 'development' });
  const easConfig = JSON.parse(fs.readFileSync(path.join(mobileRoot, 'eas.json'), 'utf8'));

  assert.equal(developmentConfig.name, 'Reel-Smart Dev');
  assert.equal(developmentConfig.android.package, `${appConfig.android.package}.dev`);
  assert.equal(developmentConfig.android.versionCode, 1);
  assert.notEqual(developmentConfig.scheme, appConfig.scheme);
  assert.deepEqual(developmentConfig.android.intentFilters, []);
  assert.equal(easConfig.build['development-android'].extends, 'development');
  assert.equal(easConfig.build['development-android'].env.APP_VARIANT, 'development');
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

test('validates the selected development build without comparing Play submission IDs', () => {
  const easConfig = {
    build: {
      'development-android': {
        android: { applicationId: `${androidPackage}.dev` },
      },
    },
    submit: {
      production: { android: { applicationId: androidPackage } },
    },
  };

  assert.doesNotThrow(() =>
    validateEasAndroidApplicationIds(
      easConfig,
      `${androidPackage}.dev`,
      'development-android',
      false
    )
  );
  assert.throws(
    () => validateEasAndroidApplicationIds(easConfig, `${androidPackage}.dev`),
    /submit profile "production"/
  );
});

test('selected production build still validates its Play submission profile', () => {
  const easConfig = {
    build: { production: {} },
    submit: {
      production: { android: { applicationId: 'com.example.wrong' } },
    },
  };

  assert.throws(
    () => validateEasAndroidApplicationIds(easConfig, androidPackage, 'production'),
    /submit profile "production"/
  );
});

test('development EAS profile resolves the isolated package and keeps the Maps key hidden', () => {
  const result = spawnSync(process.execPath, ['scripts/check-android-config.js'], {
    cwd: mobileRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      APP_VARIANT: 'development',
      EAS_BUILD_PROFILE: 'development-android',
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey,
    },
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

  assert.equal(result.status, 0, output);
  assert.match(output, /Android package: com\.createinc\.a0d94811d4bed4c27812aa3eee4f367d1\.dev/);
  assert.match(output, /Google Maps API key: configured \(value hidden\)/);
  assert.doesNotMatch(output, new RegExp(mapsKey));
});

test('Android build configuration fails closed when the Maps key is missing', () => {
  const result = spawnSync(process.execPath, ['scripts/check-android-config.js'], {
    cwd: mobileRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      APP_VARIANT: 'production',
      EAS_BUILD_PLATFORM: 'android',
      EAS_BUILD_PROFILE: 'production',
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: '',
    },
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

  assert.equal(result.status, 1, output);
  assert.match(
    output,
    /Android build configuration check failed: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not configured\./,
  );
  assert.doesNotMatch(output, new RegExp(mapsKey));
});

test('Android production build configuration fails closed when EXPO_PUBLIC_APP_URL is missing or non-production', () => {
  const missingResult = spawnSync(process.execPath, ['scripts/check-android-config.js'], {
    cwd: mobileRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      APP_VARIANT: 'production',
      EAS_BUILD_PLATFORM: 'android',
      EAS_BUILD_PROFILE: 'production',
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey,
      EXPO_PUBLIC_APP_URL: '',
    },
  });
  const missingOutput = `${missingResult.stdout ?? ''}${missingResult.stderr ?? ''}`;

  assert.equal(missingResult.status, 1, missingOutput);
  assert.match(
    missingOutput,
    /Android build configuration check failed: EXPO_PUBLIC_APP_URL is not configured\./,
  );

  assert.throws(
    () => validateProductionAppUrl('http://login.reel-smart.com'),
    /must use https:\/\//,
  );
  assert.throws(
    () => validateProductionAppUrl('https://example.spock.replit.dev'),
    /must not point to a local or development host/,
  );

  const validResult = spawnSync(process.execPath, ['scripts/check-android-config.js'], {
    cwd: mobileRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      APP_VARIANT: 'production',
      EAS_BUILD_PLATFORM: 'android',
      EAS_BUILD_PROFILE: 'production',
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey,
      EXPO_PUBLIC_APP_URL: 'https://login.reel-smart.com',
      EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY: playRevenueCatKey,
    },
  });
  const validOutput = `${validResult.stdout ?? ''}${validResult.stderr ?? ''}`;

  assert.equal(validResult.status, 0, validOutput);
  assert.match(validOutput, /App API URL: https:\/\/login\.reel-smart\.com/);
  assert.match(validOutput, /RevenueCat Play Store API key: configured \(value hidden\)/);
  assert.doesNotMatch(validOutput, new RegExp(playRevenueCatKey));
});

test('Android production build configuration fails closed when EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY is missing or wrong platform', () => {
  const missingResult = spawnSync(process.execPath, ['scripts/check-android-config.js'], {
    cwd: mobileRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      APP_VARIANT: 'production',
      EAS_BUILD_PLATFORM: 'android',
      EAS_BUILD_PROFILE: 'production',
      EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey,
      EXPO_PUBLIC_APP_URL: 'https://login.reel-smart.com',
      EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY: '',
    },
  });
  const missingOutput = `${missingResult.stdout ?? ''}${missingResult.stderr ?? ''}`;

  assert.equal(missingResult.status, 1, missingOutput);
  assert.match(
    missingOutput,
    /Android build configuration check failed: EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY is not configured\./,
  );

  for (const invalidKey of ['test_abc123', 'appl_abc123']) {
    assert.throws(
      () => validateProductionPlayStoreApiKey(invalidKey),
      (error) => {
        assert.match(error.message, /must be a Google Play RevenueCat API key/);
        assert.doesNotMatch(error.message, new RegExp(invalidKey));
        return true;
      },
    );
  }

  assert.throws(
    () => validateProductionPlayStoreApiKey('goog_'),
    /must be a Google Play RevenueCat API key/,
  );
  assert.throws(
    () => validateProductionPlayStoreApiKey('   '),
    /EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY is not configured\./,
  );

  assert.equal(validateProductionPlayStoreApiKey(playRevenueCatKey), true);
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

test('rejects malformed EAS configuration and section shapes without exposing secrets', () => {
  for (const malformedConfig of [null, [], 'invalid', 42]) {
    assert.throws(
      () => validateEasAndroidApplicationIds(malformedConfig, androidPackage),
      /EAS configuration must be an object\./
    );
  }

  for (const sectionName of ['build', 'submit']) {
    for (const malformedSection of [null, [], 'invalid', 42]) {
      const easConfig = {
        googleMapsApiKey: mapsKey,
        [sectionName]: malformedSection,
      };
      assert.throws(
        () => validateEasAndroidApplicationIds(easConfig, androidPackage),
        (error) => {
          assert.match(error.message, new RegExp(`EAS ${sectionName} section must be an object\\.`));
          assert.doesNotMatch(error.message, new RegExp(mapsKey));
          return true;
        }
      );
    }
  }
});

for (const sectionName of ['build', 'submit']) {
  test(`rejects malformed ${sectionName} profile objects and invalid extends without exposing secrets`, () => {
    for (const malformedProfile of [null, [], 'invalid', 123, true]) {
      const easConfig = {
        googleMapsApiKey: mapsKey,
        [sectionName]: {
          production: malformedProfile,
        },
      };
      assert.throws(
        () => validateEasAndroidApplicationIds(easConfig, androidPackage),
        (error) => {
          assert.match(error.message, new RegExp(`EAS ${sectionName} profile "production" is invalid\\.`));
          assert.doesNotMatch(error.message, new RegExp(mapsKey));
          return true;
        }
      );
    }

    for (const malformedEnv of [null, [], 'invalid', 123]) {
      const easConfig = {
        [sectionName]: {
          production: { env: malformedEnv },
        },
      };
      assert.throws(
        () => validateEasAndroidApplicationIds(easConfig, androidPackage),
        new RegExp(`EAS ${sectionName} profile "production" has invalid "env" settings\\.`)
      );
    }

    for (const invalidExtends of [null, '', '   ', 123, []]) {
      const easConfig = {
        [sectionName]: {
          production: { extends: invalidExtends },
        },
      };
      assert.throws(
        () => validateEasAndroidApplicationIds(easConfig, androidPackage),
        new RegExp(`EAS ${sectionName} profile "production" has an invalid "extends" value\\.`)
      );
    }

    assert.throws(
      () =>
        validateEasAndroidApplicationIds(
          { [sectionName]: { production: { extends: 'missing' } } },
          androidPackage
        ),
      new RegExp(`EAS ${sectionName} profile "production" extends unknown profile "missing"\\.`)
    );

    assert.throws(
      () =>
        validateEasAndroidApplicationIds(
          {
            [sectionName]: {
              alpha: { extends: 'beta' },
              beta: { extends: 'alpha' },
            },
          },
          androidPackage
        ),
      new RegExp(`EAS ${sectionName} profile inheritance contains a cycle`)
    );
  });

  test(`rejects malformed Android settings and invalid applicationId values in ${sectionName} profiles`, () => {
    for (const malformedAndroid of [null, [], 'com.example.reelsmart', 123, true]) {
      const easConfig = {
        [sectionName]: {
          release: {
            env: { EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey },
            android: malformedAndroid,
          },
        },
      };
      assert.throws(
        () => validateEasAndroidApplicationIds(easConfig, androidPackage),
        (error) => {
          assert.match(
            error.message,
            new RegExp(`EAS ${sectionName} profile "release" has invalid "android" settings\\.`)
          );
          assert.doesNotMatch(error.message, new RegExp(mapsKey));
          return true;
        }
      );
    }

    for (const invalidAppId of [
      undefined,
      null,
      123,
      true,
      [],
      { secret: mapsKey },
      '',
      '   ',
      'singleword',
      'com.example..bad',
      '123.example.app',
      ` ${androidPackage} `,
      mapsKey,
    ]) {
      const easConfig = {
        [sectionName]: {
          release: {
            env: { EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey },
            android: { applicationId: invalidAppId },
          },
        },
      };
      assert.throws(
        () => validateEasAndroidApplicationIds(easConfig, androidPackage),
        (error) => {
          assert.match(
            error.message,
            new RegExp(
              `EAS ${sectionName} profile "release" has an invalid Android "applicationId" value\\.`
            )
          );
          assert.doesNotMatch(error.message, new RegExp(mapsKey));
          return true;
        }
      );
    }
  });
}

test('rejects missing selected build profiles and invalid resolved Android package names', () => {
  assert.throws(
    () => validateEasAndroidApplicationIds({ build: {} }, androidPackage, 'production'),
    /EAS build profile "production" is missing\./
  );
  assert.throws(
    () => validateEasAndroidApplicationIds({}, androidPackage, 'production'),
    /EAS build profile "production" is missing\./
  );
  for (const invalidPackage of [undefined, null, '', 'invalid', 'com.example..bad']) {
    assert.throws(
      () => validateEasAndroidApplicationIds({ build: { production: {} } }, invalidPackage),
      /resolved Expo Android package is missing or invalid\./
    );
  }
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
      APP_VARIANT: 'production',
      EAS_BUILD_PROFILE: '',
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

test('refuses to build a release with Pro forced on', () => {
  for (const platform of ['android', 'ios']) {
    for (const profile of ['production', 'production-ios', 'play-store-testing', 'play-store-install', '']) {
      const result = spawnSync(process.execPath, ['scripts/check-android-config.js'], {
        cwd: mobileRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          EAS_BUILD_PLATFORM: platform,
          EAS_BUILD_PROFILE: profile,
          EXPO_PUBLIC_FORCE_PRO: 'true',
        },
      });

      assert.equal(result.status, 1, `${platform} ${profile}`);
      assert.match(result.stderr, /EXPO_PUBLIC_FORCE_PRO is "true"/);
    }
  }
});

test('allows forced Pro only in the test profiles', () => {
  for (const profile of ['preview', 'preview-android', 'android-smoke']) {
    validateForcePro('true', profile);
  }
  validateForcePro('false', 'production');
  validateForcePro(undefined, 'production');
});
