import path from 'node:path';

jest.mock('expo/metro-config', () => ({
  getDefaultConfig: jest.fn(() => ({
    watchFolders: [],
    resolver: {},
    transformer: {
      getTransformOptions: jest.fn(async () => ({})),
    },
  })),
}));

jest.mock('metro-cache', () => ({
  FileStore: jest.fn(),
}));

const metroConfig = require('../../metro.config.js');

describe('mobile metro resolver', () => {
  it('does not alias react-native TextInput into a recursive polyfill on Android or iOS', () => {
    const reactNativeEntry = path.resolve(
      __dirname,
      '../../../../node_modules/react-native/index.js'
    );

    for (const platform of ['android', 'ios'] as const) {
      const resolveRequest = jest.fn((_ctx, moduleName: string) => ({
        type: 'sourceFile',
        filePath: moduleName,
      }));

      metroConfig.resolver.resolveRequest(
        { originModulePath: reactNativeEntry, resolveRequest },
        './Libraries/Components/TextInput/TextInput',
        platform
      );

      expect(resolveRequest).toHaveBeenCalledWith(
        expect.anything(),
        './Libraries/Components/TextInput/TextInput',
        platform
      );
    }
  });
});
