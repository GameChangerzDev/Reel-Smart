const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const projectRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(projectRoot, '../..');
const appConfigPath = path.join(projectRoot, 'app.config.js');
const defaultPreviewPath = path.join(repositoryRoot, 'deliverables', 'android-adaptive-icon-mask-preview.html');
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const maxDecodedBytes = 256 * 1024 * 1024;
const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = (crc & 1) === 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

function fail(message) {
  console.error(`App image check failed: ${message}`);
  process.exitCode = 1;
}

function getConfiguredImages(config) {
  const splashPlugin = config.plugins?.find((plugin) => {
    const pluginName = Array.isArray(plugin) ? plugin[0] : plugin;
    return pluginName === 'expo-splash-screen';
  });

  return [
    { name: 'app icon', file: config.icon },
    { name: 'Android adaptive icon', file: config.android?.adaptiveIcon?.foregroundImage },
    { name: 'splash image', file: Array.isArray(splashPlugin) ? splashPlugin[1]?.image : undefined },
  ];
}

function calculateCrc32(contents) {
  let crc = 0xffffffff;
  for (const byte of contents) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getPassDimensions(size, start, step) {
  return size <= start ? 0 : Math.ceil((size - start) / step);
}

function validateDecodedImage(compressedData, width, height, bitDepth, colorType, interlaceMethod) {
  const channelsByColorType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bitsPerPixel = channelsByColorType[colorType] * bitDepth;
  const passes =
    interlaceMethod === 0
      ? [{ startX: 0, startY: 0, stepX: 1, stepY: 1 }]
      : [
          { startX: 0, startY: 0, stepX: 8, stepY: 8 },
          { startX: 4, startY: 0, stepX: 8, stepY: 8 },
          { startX: 0, startY: 4, stepX: 4, stepY: 8 },
          { startX: 2, startY: 0, stepX: 4, stepY: 4 },
          { startX: 0, startY: 2, stepX: 2, stepY: 4 },
          { startX: 1, startY: 0, stepX: 2, stepY: 2 },
          { startX: 0, startY: 1, stepX: 1, stepY: 2 },
        ];

  let expectedBytes = 0;
  const passRows = [];
  for (const pass of passes) {
    const passWidth = getPassDimensions(width, pass.startX, pass.stepX);
    const passHeight = getPassDimensions(height, pass.startY, pass.stepY);
    if (passWidth === 0 || passHeight === 0) continue;

    const rowBytes = Math.ceil((passWidth * bitsPerPixel) / 8);
    expectedBytes += passHeight * (rowBytes + 1);
    passRows.push({ passHeight, rowBytes });
  }

  if (!Number.isSafeInteger(expectedBytes) || expectedBytes > maxDecodedBytes) {
    throw new Error(`decoded image data exceeds the ${maxDecodedBytes / (1024 * 1024)} MiB safety limit`);
  }

  let decoded;
  let inflater;
  try {
    ({ buffer: decoded, engine: inflater } = zlib.inflateSync(compressedData, {
      info: true,
      maxOutputLength: expectedBytes + 1,
    }));
  } catch (error) {
    throw new Error(`image data cannot be decompressed (${error.message})`);
  }

  if (inflater.bytesWritten !== compressedData.length) {
    throw new Error('image data contains bytes after the compressed PNG stream');
  }
  if (decoded.length !== expectedBytes) {
    throw new Error(`decoded image data has an invalid length (expected ${expectedBytes} bytes, found ${decoded.length})`);
  }

  let offset = 0;
  for (const { passHeight, rowBytes } of passRows) {
    for (let row = 0; row < passHeight; row += 1) {
      const filterMethod = decoded[offset];
      if (filterMethod > 4) {
        throw new Error(`image data uses an invalid row filter (${filterMethod})`);
      }
      offset += rowBytes + 1;
    }
  }
}

function validatePng(contents) {
  if (!Buffer.isBuffer(contents) || !contents.subarray(0, 8).equals(pngSignature)) {
    throw new Error('PNG signature is missing or invalid');
  }

  let offset = pngSignature.length;
  let chunkCount = 0;
  let seenHeader = false;
  let seenPalette = false;
  let seenImageData = false;
  let imageDataEnded = false;
  let seenEnd = false;
  let width;
  let height;
  let bitDepth;
  let colorType;
  let interlaceMethod;
  const imageData = [];

  while (offset < contents.length) {
    if (contents.length - offset < 12) {
      throw new Error('PNG ends before the next complete chunk');
    }

    const length = contents.readUInt32BE(offset);
    if (length > 0x7fffffff) {
      throw new Error('PNG contains a chunk larger than the format allows');
    }
    const chunkStart = offset + 4;
    const chunkEnd = chunkStart + 4 + length;
    if (chunkEnd + 4 > contents.length) {
      throw new Error('PNG contains a truncated chunk');
    }

    const typeBytes = contents.subarray(chunkStart, chunkStart + 4);
    const type = typeBytes.toString('ascii');
    if (
      ![...typeBytes].every(
        (byte) => (byte >= 0x41 && byte <= 0x5a) || (byte >= 0x61 && byte <= 0x7a),
      )
    ) {
      throw new Error('PNG contains an invalid chunk type');
    }
    if ((typeBytes[2] & 0x20) !== 0) {
      throw new Error(`PNG contains a ${type} chunk with an invalid reserved bit`);
    }
    if (chunkCount === 0 && type !== 'IHDR') {
      throw new Error('PNG does not begin with an IHDR chunk');
    }

    const chunkData = contents.subarray(chunkStart + 4, chunkEnd);
    const storedCrc = contents.readUInt32BE(chunkEnd);
    if (calculateCrc32(contents.subarray(chunkStart, chunkEnd)) !== storedCrc) {
      throw new Error(`${type} chunk checksum does not match`);
    }

    if (seenImageData && type !== 'IDAT') imageDataEnded = true;
    if (type === 'IHDR') {
      if (seenHeader || chunkCount !== 0 || length !== 13) {
        throw new Error('PNG contains an invalid IHDR chunk');
      }
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      const compressionMethod = chunkData[10];
      const filterMethod = chunkData[11];
      interlaceMethod = chunkData[12];
      const validDepths = {
        0: [1, 2, 4, 8, 16],
        2: [8, 16],
        3: [1, 2, 4, 8],
        4: [8, 16],
        6: [8, 16],
      };

      if (width === 0 || height === 0 || width > 0x7fffffff || height > 0x7fffffff) {
        throw new Error('PNG dimensions are invalid');
      }
      if (!validDepths[colorType]?.includes(bitDepth)) {
        throw new Error('PNG uses an invalid bit depth and color type combination');
      }
      if (compressionMethod !== 0 || filterMethod !== 0 || ![0, 1].includes(interlaceMethod)) {
        throw new Error('PNG uses an unsupported compression, filter, or interlace method');
      }
      seenHeader = true;
    } else if (type === 'PLTE') {
      if (
        !seenHeader ||
        seenPalette ||
        seenImageData ||
        colorType === 0 ||
        colorType === 4 ||
        length === 0 ||
        length > 768 ||
        length % 3 !== 0 ||
        (colorType === 3 && length / 3 > 2 ** bitDepth)
      ) {
        throw new Error('PNG contains an invalid PLTE chunk');
      }
      seenPalette = true;
    } else if (type === 'IDAT') {
      if (!seenHeader || imageDataEnded || (colorType === 3 && !seenPalette)) {
        throw new Error('PNG contains an out-of-order IDAT chunk');
      }
      seenImageData = true;
      imageData.push(chunkData);
    } else if (type === 'IEND') {
      if (length !== 0 || !seenImageData) {
        throw new Error('PNG contains an invalid IEND chunk');
      }
      seenEnd = true;
      offset = chunkEnd + 4;
      if (offset !== contents.length) {
        throw new Error('PNG contains data after its IEND chunk');
      }
      break;
    } else if ((typeBytes[0] & 0x20) === 0) {
      throw new Error(`PNG contains an unknown critical ${type} chunk`);
    }

    offset = chunkEnd + 4;
    chunkCount += 1;
  }

  if (!seenHeader || !seenImageData || !seenEnd) {
    throw new Error('PNG is missing a required IHDR, IDAT, or IEND chunk');
  }
  if (colorType === 3 && !seenPalette) {
    throw new Error('indexed-color PNG is missing its PLTE chunk');
  }

  validateDecodedImage(Buffer.concat(imageData), width, height, bitDepth, colorType, interlaceMethod);
}

function validateConfiguredImages(config, root = projectRoot) {
  let valid = true;

  for (const image of getConfiguredImages(config)) {
    if (typeof image.file !== 'string' || image.file.trim() === '') {
      fail(`the ${image.name} path is missing from app.config.js.`);
      valid = false;
      continue;
    }

    const imagePath = path.resolve(root, image.file);
    let contents;
    try {
      contents = fs.readFileSync(imagePath);
    } catch (error) {
      if (error.code === 'ENOENT') {
        fail(`the ${image.name} file does not exist: ${image.file}`);
      } else {
        fail(`the ${image.name} file could not be read: ${image.file} (${error.message})`);
      }
      valid = false;
      continue;
    }

    if (path.extname(image.file).toLowerCase() !== '.png') {
      fail(`the ${image.name} file is not a valid PNG: ${image.file}`);
      valid = false;
      continue;
    }

    try {
      validatePng(contents);
    } catch (error) {
      fail(`the ${image.name} file is not a valid PNG: ${image.file} (${error.message})`);
      valid = false;
      continue;
    }

    console.log(`${image.name}: valid PNG (${image.file})`);
  }

  return valid;
}

function getAdaptiveIconPreviewMarkup(config, root = projectRoot) {
  const adaptiveIcon = config.android?.adaptiveIcon;
  const foregroundImage = adaptiveIcon?.foregroundImage;
  const backgroundColor = adaptiveIcon?.backgroundColor;

  if (typeof foregroundImage !== 'string' || foregroundImage.trim() === '') {
    throw new Error('the Android adaptive icon foreground path is missing from app.config.js.');
  }
  if (typeof backgroundColor !== 'string' || !/^#[\da-f]{6}$/i.test(backgroundColor)) {
    throw new Error('the Android adaptive icon backgroundColor must be a six-digit hex color.');
  }

  const imagePath = path.resolve(root, foregroundImage);
  const foregroundData = fs.readFileSync(imagePath).toString('base64');
  const masks = [
    {
      name: 'Circle',
      shape: '<circle cx="128" cy="128" r="128"/>',
    },
    {
      name: 'Rounded square',
      shape: '<rect x="0" y="0" width="256" height="256" rx="56"/>',
    },
    {
      name: 'Squircle',
      shape:
        '<path d="M128 0 C213 0 256 43 256 128 C256 213 213 256 128 256 C43 256 0 213 0 128 C0 43 43 0 128 0Z"/>',
    },
    {
      name: 'Teardrop',
      shape:
        '<path d="M0 0 H128 C198 0 256 58 256 128 C256 198 198 256 128 256 C58 256 0 198 0 128Z"/>',
    },
  ];

  const maskCards = masks
    .map(
      ({ name, shape }, index) => `
      <g transform="translate(${20 + index * 220} 24)">
        <rect width="200" height="230" rx="16" fill="#fff" stroke="#dce2ec"/>
        <clipPath id="mask-${index}">${shape}</clipPath>
        <g transform="translate(20 24) scale(0.625)" clip-path="url(#mask-${index})">
          <rect width="256" height="256" fill="${backgroundColor}"/>
          <use href="#foreground-image" width="256" height="256"/>
        </g>
        <text x="100" y="211" text-anchor="middle">${name}</text>
      </g>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Android adaptive icon mask preview</title>
    <style>
      :root { color-scheme: light; font: 16px/1.5 system-ui, sans-serif; color: #172033; background: #f4f6fa; }
      body { max-width: 940px; margin: 0 auto; padding: 32px 20px 48px; }
      h1 { margin: 0 0 8px; font-size: clamp(1.5rem, 4vw, 2rem); }
      p { margin: 0 0 24px; color: #536078; }
      .preview { display: block; width: 100%; height: auto; }
      text { font: 600 15px system-ui, sans-serif; fill: #172033; }
    </style>
  </head>
  <body>
    <h1>Android adaptive icon preview</h1>
    <p>Configured foreground over ${backgroundColor}, clipped to common Android launcher shapes. Compare the edges before building; launchers can vary slightly by device.</p>
    <svg class="preview" viewBox="0 0 900 520" role="img" aria-label="Android adaptive icon preview under four launcher masks and foreground transparency">
      <defs>
        <image id="foreground-image" href="data:image/png;base64,${foregroundData}" width="256" height="256" preserveAspectRatio="xMidYMid meet"/>
          <pattern id="checker" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#fff"/>
            <path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#cbd3df"/>
          </pattern>
      </defs>
      ${maskCards}
      <rect x="100" y="280" width="700" height="220" rx="16" fill="#fff" stroke="#dce2ec"/>
      <rect x="130" y="300" width="180" height="180" fill="url(#checker)"/>
      <use href="#foreground-image" x="130" y="300" width="180" height="180"/>
      <text x="350" y="365" font-size="19">Foreground transparency</text>
      <text x="350" y="397" font-weight="400">Checkerboard areas are transparent.</text>
      <text x="350" y="423" font-weight="400">The launcher previews show the configured</text>
      <text x="350" y="449" font-weight="400">background color through those areas.</text>
    </svg>
  </body>
</html>
`;
}

function writeAdaptiveIconPreview(config, root = projectRoot, outputPath = defaultPreviewPath) {
  const markup = getAdaptiveIconPreviewMarkup(config, root);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, markup);
  return outputPath;
}

function main() {
  let config;
  try {
    config = require(appConfigPath);
  } catch (error) {
    fail(`unable to resolve app.config.js (${error.message})`);
    return;
  }

  if (validateConfiguredImages(config)) {
    try {
      const previewPath = writeAdaptiveIconPreview(config);
      console.log(`Android adaptive icon masks: preview written to ${path.relative(repositoryRoot, previewPath)}`);
    } catch (error) {
      fail(`unable to generate the Android adaptive icon mask preview (${error.message})`);
      return;
    }
    console.log('All configured app images are complete, valid PNG files.');
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  getAdaptiveIconPreviewMarkup,
  getConfiguredImages,
  validateConfiguredImages,
  validatePng,
  writeAdaptiveIconPreview,
};
