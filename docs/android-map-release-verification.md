# Android map release verification

Use this checklist after changing the Android package, Google Maps key, or EAS
Android signing credentials.

## Verify the build inputs

From the repository root, run:

```sh
node apps/mobile/scripts/check-android-config.js
```

This checks that the resolved Android package is valid, EAS build/submit
application IDs do not conflict with it, and
`EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is configured without printing the key.

Build an installable, production-based APK:

```sh
cd apps/mobile
eas build --platform android --profile android-smoke
```

The `android-smoke` profile extends `production`, uses production app settings,
and produces an internal APK for device testing.

## Match Google Cloud key restrictions

For the APK being tested, obtain its signing certificate SHA-1 with Android
SDK Build Tools:

```sh
apksigner verify --print-certs path/to/android-smoke.apk
```

In Google Cloud Console, verify the Android application restriction for the
Maps API key includes both:

- Package: `com.createinc.a0d94811d4bed4c27812aa3eee4f367d1`
- The SHA-1 certificate fingerprint printed for the APK under test

If testing a Play-distributed build, also verify the Play App Signing
certificate fingerprint is allowed. The upload key and the certificate on an
APK installed directly from EAS may differ from the Play App Signing
certificate.

## Verify tiles on Android

Install the APK on an Android emulator or device, sign in, and open the Map
tab. Confirm that the map renders recognizable Google map tiles and labels,
not a blank or gray grid. Record the build ID, profile, package, and SHA-1
fingerprint with the result. Repeat after changing either the package or
signing credentials.

Before installing, confirm the built APK contains the native Maps key entry
without printing its value:

```sh
unzip -p android-smoke.apk AndroidManifest.xml \
  | strings \
  | grep -Fq 'com.google.android.geo.API_KEY' \
  && echo 'Maps metadata present' \
  || echo 'Maps metadata missing'
```

Do not treat a build without this manifest entry as a valid tile test.

## Current verification evidence

- `check-android-config.js` passes in this workspace.
- The resolved package is `com.createinc.a0d94811d4bed4c27812aa3eee4f367d1`.
- A local Android prebuild generated the Maps key metadata entry in the
  manifest; the key value was not displayed.
- The latest available internal APK is build `20b04080-a378-408c-9e1a-d0ed991485f8`
  (`preview-android`). Its signing certificate SHA-1 is
  `B4:80:5D:15:C4:D4:DB:DE:5E:D1:98:78:2D:E3:9B:AA:2F:C8:41:0E`.
- The user confirmed that Google Cloud allows this package and SHA-1 pair.
- The uploaded screen recording shows the Map tab opening with a blank canvas
  and no map tiles or labels, so the device check did not pass.
- The separately inspected EAS APK did not contain the Maps metadata entry.
  Its source commit is not present in this workspace, so rebuild from the
  current source and repeat the APK manifest and device checks.
- The connected EAS build source does not have the workspace's `android-smoke`
  profile. A matching release-like APK cannot be triggered from that source
  until the current mobile workspace is available to EAS Build.
