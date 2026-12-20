const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const zlib = require('node:zlib');
const {
  getAdaptiveIconPreviewMarkup,
  validateConfiguredImages,
  validatePng,
  writeAdaptiveIconPreview,
} = require('./check-app-images');

const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function crc32(contents) {
  let crc = 0xffffffff;
  for (const byte of contents) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 1) === 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeAndData = Buffer.concat([Buffer.from(type), data]);
  const header = Buffer.alloc(4);
  header.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([header, typeAndData, checksum]);
}

function makePng(scanline = Buffer.from([0, 0x24, 0x68, 0xac]), interlaceMethod = 0) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0);
  header.writeUInt32BE(1, 4);
  header[8] = 8;
  header[9] = 2;
  header[12] = interlaceMethod;

  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(scanline)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

test('accepts a complete PNG with valid checksums and decoded scanlines', () => {
  assert.doesNotThrow(() => validatePng(makePng()));
});

test('accepts a valid Adam7-interlaced PNG', () => {
  assert.doesNotThrow(() => validatePng(makePng(undefined, 1)));
});

test('previews configured foreground and background under common Android masks', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adaptive-icon-preview-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'foreground.png'), makePng());

  const config = {
    android: {
      adaptiveIcon: {
        foregroundImage: './foreground.png',
        backgroundColor: '#1E3A5F',
      },
    },
  };
  const markup = getAdaptiveIconPreviewMarkup(config, root);

  for (const mask of ['Circle', 'Rounded square', 'Squircle', 'Teardrop']) {
    assert.match(markup, new RegExp(mask));
  }
  assert.match(markup, /#1E3A5F/);
  assert.match(markup, /data:image\/png;base64,/);
  assert.match(markup, /[Cc]heckerboard/);
  assert.match(markup, /Foreground transparency/);

  const outputPath = path.join(root, 'preview', 'adaptive-icon.html');
  assert.equal(writeAdaptiveIconPreview(config, root, outputPath), outputPath);
  assert.equal(fs.readFileSync(outputPath, 'utf8'), markup);
});

test('rejects a missing or invalid adaptive icon background color', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adaptive-icon-preview-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'foreground.png'), makePng());

  assert.throws(
    () =>
      getAdaptiveIconPreviewMarkup(
        { android: { adaptiveIcon: { foregroundImage: './foreground.png', backgroundColor: 'navy' } } },
        root,
      ),
    /backgroundColor must be a six-digit hex color/,
  );
});

test('rejects a truncated PNG chunk after its valid signature', () => {
  assert.throws(
    () => validatePng(Buffer.concat([signature, Buffer.from([0, 0, 0, 13])])),
    /ends before the next complete chunk|truncated chunk/,
  );
});

test('rejects corrupt compressed image data even when its chunk checksum matches', () => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0);
  header.writeUInt32BE(1, 4);
  header[8] = 8;
  header[9] = 2;
  const malformedData = Buffer.alloc(12, 0);
  const png = Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', malformedData),
    chunk('IEND', Buffer.alloc(0)),
  ]);

  assert.throws(() => validatePng(png), /cannot be decompressed/);
});

test('rejects invalid decoded row filters', () => {
  assert.throws(() => validatePng(makePng(Buffer.from([5, 0x24, 0x68, 0xac]))), /invalid row filter/);
});

test('names the configured image and path when PNG data is broken', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'app-image-check-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'broken-icon.png'), Buffer.concat([signature, Buffer.from([0, 0, 0, 13])]));
  fs.writeFileSync(path.join(root, 'adaptive.png'), makePng());
  fs.writeFileSync(path.join(root, 'splash.png'), makePng());

  const messages = [];
  const previousError = console.error;
  const previousLog = console.log;
  const previousExitCode = process.exitCode;
  console.error = (message) => messages.push(message);
  console.log = () => {};
  process.exitCode = undefined;
  try {
    assert.equal(
      validateConfiguredImages(
        {
          icon: 'broken-icon.png',
          android: { adaptiveIcon: { foregroundImage: 'adaptive.png' } },
          plugins: [['expo-splash-screen', { image: 'splash.png' }]],
        },
        root,
      ),
      false,
    );
  } finally {
    console.error = previousError;
    console.log = previousLog;
    process.exitCode = previousExitCode;
  }

  assert.match(messages[0], /app icon/);
  assert.match(messages[0], /broken-icon\.png/);
  assert.match(messages[0], /ends before the next complete chunk|truncated chunk/);
});
