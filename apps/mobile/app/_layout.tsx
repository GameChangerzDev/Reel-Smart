import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { AuthService } from "@/services/AuthService";
import { FirebaseAuthTypes } from "@react-native-firebase/auth";
import Purchases from "react-native-purchases";
import { Platform } from "react-native";

export default function RootLayout() {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Initialize RevenueCat SDK with platform-specific API keys
    const apiKey = Platform.OS === 'ios'
      ? process.env.REVENUECAT_API_KEY_IOS || "appl_PlaceholderIOSKey"
      : process.env.REVENUECAT_API_KEY || "goog_LEgVnBX";

    if (apiKey) {
      Purchases.setDebugLogsEnabled(true);
      Purchases.configure({ apiKey });
    }

    const subscriber = AuthService.onAuthStateChanged((user) => {
      setUser(user);
      if (initializing) setInitializing(false);
    });
    return subscriber;
  }, []);

  if (initializing) return null;

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: user ? "Baking AI" : "Login",
          headerShown: !!user
        }}
      />
    </Stack>
  );
}
