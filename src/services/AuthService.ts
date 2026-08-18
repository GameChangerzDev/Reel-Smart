import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { Alert } from 'react-native';

export class AuthService {
  static onAuthStateChanged(callback: (user: FirebaseAuthTypes.User | null) => void) {
    return auth().onAuthStateChanged(callback);
  }

  static async sendSignInLink(email: string) {
    const actionCodeSettings: FirebaseAuthTypes.ActionCodeSettings = {
      url: 'https://reelsmart.web.app/auth/finish',
      handleCodeInApp: true,
      android: {
        packageName: 'com.reel_smart.fishing',
        installApp: true,
        minimumVersion: '24',
      },
      ios: {
        bundleId: 'com.reel-smart.reel-smartai',
      },
    };

    try {
      await auth().sendSignInLinkToEmail(email, actionCodeSettings);
      return true;
    } catch (error: any) {
      Alert.alert('Error', error.message);
      return false;
    }
  }

  static async signOut() {
    try {
      await auth().signOut();
    } catch (error: any) {
      console.error(error);
    }
  }

  static isSignInWithEmailLink(link: string) {
    return auth().isSignInWithEmailLink(link);
  }

  static async signInWithEmailLink(email: string, link: string) {
    try {
      await auth().signInWithEmailLink(email, link);
      return true;
    } catch (error: any) {
      Alert.alert('Error', error.message);
      return false;
    }
  }
}
