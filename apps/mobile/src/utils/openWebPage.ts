import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

/**
 * Opens one of our own web pages in a browser. The Android app claims every
 * reel-smart.com link, so a plain openURL reopens the app on a missing screen.
 * Naming the browser keeps the link out of the app.
 */
export async function openWebPage(url: string): Promise<void> {
  try {
    if (Platform.OS === 'android') {
      const browsers = await WebBrowser.getCustomTabsSupportingBrowsersAsync();
      const browserPackage =
        browsers.preferredBrowserPackage ??
        browsers.defaultBrowserPackage ??
        browsers.browserPackages[0];
      if (browserPackage) {
        await WebBrowser.openBrowserAsync(url, { browserPackage });
        return;
      }
    }
    await Linking.openURL(url);
  } catch (error) {
    console.warn('[openWebPage] Could not open the page:', error);
  }
}
