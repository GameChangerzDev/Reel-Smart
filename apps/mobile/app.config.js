const appJson = require('./app.json');

module.exports = {
  ...appJson,
  expo: {
    ...appJson.expo,
    name: "ReelSmart",
    slug: "reel-smart",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.reel-smart.reel-smartai",
      googleServicesFile: "./GoogleService-Info.plist",
      infoPlist: {
        "ITSAppUsesNonExemptEncryption": false
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.createinc.a0d94811d4bed4c27812aa3eee4f367d1",
      googleServicesFile: "./google-services.json"
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "expo-router",
      ["@react-native-firebase/app", { "forceStaticLinking": true }],
      ["@react-native-firebase/auth", { "forceStaticLinking": true }],
      [
        "expo-build-properties",
        {
          "android": {
            "minSdkVersion": 24
          },
          "ios": {
            "deploymentTarget": "15.1",
            "useFrameworks": "static",
            "forceStaticLinking": ["RNFBApp", "RNFBAuth"]
          }
        }
      ]
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      ...appJson.expo?.extra,
      router: {
        origin: false
      },
      eas: {
        projectId: "1de74ad4-1dfc-4a01-b9a6-6b3c132d53b8"
      }
    },
    owner: "reelsmart"
  }
};
