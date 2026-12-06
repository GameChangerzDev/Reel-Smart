import { useEffect, useState } from "react";
import { AuthService } from "@/services/AuthService";
import { FirebaseAuthTypes } from "@react-native-firebase/auth";
import AuthScreen from "@/screens/AuthScreen";
import BakingScreen from "@/screens/BakingScreen";

export default function Home() {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

  useEffect(() => {
    const subscriber = AuthService.onAuthStateChanged(setUser);
    return subscriber;
  }, []);

  if (!user) {
    return <AuthScreen />;
  }

  return <BakingScreen onSignOut={() => AuthService.signOut()} />;
}
