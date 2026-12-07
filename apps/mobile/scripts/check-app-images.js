const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const appConfigPath = path.join(projectRoot, 'app.config.js');
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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

    if (path.extname(image.file).toLowerCase() !== '.png' || !contents.subarray(0, 8).equals(pngSignature)) {
      fail(`the ${image.name} file is not a valid PNG: ${image.file}`);
      valid = false;
      continue;
    }

    console.log(`${image.name}: valid PNG (${image.file})`);
  }

  return valid;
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
    console.log('All configured app images are present and have valid PNG signatures.');
  }
}

if (require.main === module) {
  main();
}

module.exports = { getConfiguredImages, validateConfiguredImages };
