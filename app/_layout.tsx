import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { AuthService } from "@/services/AuthService";
import { FirebaseAuthTypes } from "@react-native-firebase/auth";

export default function RootLayout() {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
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
