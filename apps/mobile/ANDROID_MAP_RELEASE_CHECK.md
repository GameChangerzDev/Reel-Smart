# Android map release check

Use this checklist before a wider Android release to verify Google Maps tiles
with the release-like `android-smoke` APK.

## Build and inspect

1. Build from the mobile source with the `android-smoke` EAS profile. Record the
   build ID and Git commit, and wait for a successful APK artifact.
2. Confirm the APK package name is
   `com.createinc.a0d94811d4bed4c27812aa3eee4f367d1`.
3. Verify the APK signature and read its SHA-1 certificate fingerprint:

   ```sh
   apksigner verify --print-certs path/to/app.apk
   ```

4. Confirm the merged Android manifest contains
   `com.google.android.geo.API_KEY`. Do not print, paste, or share the key
   value.
5. In Google Cloud, verify that the key used by the EAS Preview environment:
   - allows the APK package name and the SHA-1 fingerprint from this build;
   - allows the Maps SDK for Android API;
   - belongs to a project with billing enabled.

   Do not share the key value when reporting verification results.

## Test on Android

1. Install the APK on a physical Android device and open the map screen.
2. Set **Settings → Map Style → Standard**.
3. Wait for base-map tiles to render; the Google watermark alone does not count
   as a pass.
4. If tiles are blank, open Google Maps on the same device and network. Retry
   with Wi-Fi off and mobile data on, and check whether a VPN or Private DNS is
   affecting the connection.
5. Record the device, network, map style, result, build ID, package name, and
   signer SHA-1. Redact API keys, tokens, and signed download URLs from logs.

## Latest verification

- Build `1377115d-fbe0-4ea3-bea9-a6848794131b`, commit
  `a21bef3f24a322b4f0b4d5e83ea3f1cdd026b810`.
- Package: `com.createinc.a0d94811d4bed4c27812aa3eee4f367d1`.
- APK signer SHA-1:
  `B4:80:5D:15:C4:D4:DB:DE:5E:D1:98:78:2D:E3:9B:AA:2F:C8:41:0E`.
- The package and SHA-1 matched the Android restriction on the same Maps key.
- On the tested Pixel 10 Pro XL, Reel-Smart and Google Maps both showed blank
  tiles on the original network; both loaded tiles on mobile data with VPN and
  Private DNS disabled.
