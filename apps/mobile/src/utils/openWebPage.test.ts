import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { openWebPage } from './openWebPage';

jest.mock('react-native', () => ({
  Linking: { openURL: jest.fn(() => Promise.resolve()) },
  Platform: { OS: 'android' },
}));
jest.mock('expo-web-browser', () => ({
  getCustomTabsSupportingBrowsersAsync: jest.fn(),
  openBrowserAsync: jest.fn(() => Promise.resolve()),
}));

const url = 'https://reel-smart.com/terms';
const browsers = WebBrowser.getCustomTabsSupportingBrowsersAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'android';
});

it('names a browser on Android so the app cannot catch its own link', async () => {
  browsers.mockResolvedValue({ preferredBrowserPackage: 'com.android.chrome', browserPackages: [] });
  await openWebPage(url);
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(url, {
    browserPackage: 'com.android.chrome',
  });
  expect(Linking.openURL).not.toHaveBeenCalled();
});

it('keeps the normal link handling on iOS', async () => {
  Platform.OS = 'ios';
  await openWebPage(url);
  expect(Linking.openURL).toHaveBeenCalledWith(url);
});
