import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateSync } from 'node:zlib';
import {
  analyzeMapTiles,
  checkForStartupError,
  redactSensitiveText,
} from './smoke-android-startup.mjs';

function createPng(width, height, colorAt) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const chunk = (type, data) => {
    const result = Buffer.alloc(12 + data.length);
    result.writeUInt32BE(data.length, 0);
    result.write(type, 4, 4, 'ascii');
    data.copy(result, 8);
    result.writeUInt32BE(0, 8 + data.length);
    return result;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;

  const rawPixels = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (width * 4 + 1);
    rawPixels[rowOffset] = 0;
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue] = colorAt(x, y);
      const pixelOffset = rowOffset + 1 + x * 4;
      rawPixels[pixelOffset] = red;
      rawPixels[pixelOffset + 1] = green;
      rawPixels[pixelOffset + 2] = blue;
      rawPixels[pixelOffset + 3] = 255;
    }
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rawPixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const bounds = { left: 0, top: 0, right: 160, bottom: 160 };

test('fails a uniform blank map surface', () => {
  const screenshot = createPng(160, 160, () => [224, 224, 224]);
  const result = analyzeMapTiles(screenshot, bounds);

  assert.equal(result.loaded, false);
  assert.equal(result.distinctColorBuckets, 1);
});

test('accepts varied map-tile colors and luminance', () => {
  const colors = [
    [230, 235, 220],
    [190, 220, 235],
    [245, 240, 220],
    [180, 205, 175],
    [210, 205, 190],
    [155, 190, 210],
  ];
  const screenshot = createPng(160, 160, (x, y) => colors[((x >> 4) + (y >> 4) * 2) % colors.length]);
  const result = analyzeMapTiles(screenshot, bounds);

  assert.equal(result.loaded, true);
  assert.ok(result.distinctColorBuckets >= 5);
  assert.ok(result.luminanceDeviation >= 8);
});

test('redacts Google Maps keys and signed URLs', () => {
  const mapsKey = `AIza${'a'.repeat(35)}`;
  const signedUrl = 'https://example.test/artifact.apk?X-Amz-Signature=private';
  const output = redactSensitiveText(`key=${mapsKey} ${signedUrl}`);

  assert.doesNotMatch(output, new RegExp(mapsKey));
  assert.doesNotMatch(output, /https?:\/\//);
  assert.match(output, /\[REDACTED_MAPS_KEY\]/);
  assert.match(output, /\[REDACTED_URL\]/);
});

for (const [label, logLine] of [
  ['React Native JavaScript errors', 'E/ReactNativeJS: onboarding storage failed'],
  ['Android runtime errors', 'E/AndroidRuntime: startup crashed'],
  ['fatal Android exceptions', 'FATAL EXCEPTION: main'],
]) {
  test(`fails startup verification on ${label}`, () => {
    assert.throws(
      () => checkForStartupError(logLine, '/tmp/android-startup.log'),
      /Android reported a startup error/
    );
  });
}

test('allows startup logs without a React Native or Android runtime error', () => {
  assert.doesNotThrow(() =>
    checkForStartupError('I/ActivityTaskManager: app resumed', '/tmp/android-startup.log')
  );
});
