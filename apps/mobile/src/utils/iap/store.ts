import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface InAppPurchaseState {
  isReady: boolean;
  offerings: any | null;
  isSubscribed: boolean;
  setIsSubscribed: (isSubscribed: boolean) => void;
  setOfferings: (offerings: any | null) => void;
  setIsReady: (isReady: boolean) => void;
}

export const useInAppPurchaseStore = create<InAppPurchaseState>()(
  persist(
    (set) => ({
      isReady: false,
      offerings: null,
      isSubscribed: false,
      setIsSubscribed: (isSubscribed) => set({ isSubscribed }),
      setOfferings: (offerings) => set({ offerings }),
      setIsReady: (isReady) => set({ isReady }),
    }),
    {
      name: 'reel-smart-iap',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist isSubscribed — offerings and isReady must always be re-fetched
      // from RevenueCat on each launch (they can go stale).
      partialize: (state) => ({ isSubscribed: state.isSubscribed }),
    }
  )
);
