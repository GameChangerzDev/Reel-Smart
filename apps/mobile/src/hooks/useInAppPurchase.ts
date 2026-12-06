import { useState, useEffect } from 'react';
import Purchases, { PurchasesPackage, CustomerInfo } from 'react-native-purchases';

export function useInAppPurchase() {
  const [offerings, setOfferings] = useState<PurchasesPackage[]>([]);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function initPurchases() {
      try {
        setLoading(true);
        const offeringsData = await Purchases.getOfferings();
        if (offeringsData.current && offeringsData.current.availablePackages) {
          setOfferings(offeringsData.current.availablePackages);
        }
        const info = await Purchases.getCustomerInfo();
        setCustomerInfo(info);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }

    initPurchases();
  }, []);

  const purchasePackage = async (packageToPurchase: PurchasesPackage) => {
    try {
      setError(null);
      const result = await Purchases.purchasePackage(packageToPurchase);
      setCustomerInfo(result.customerInfo);
      return true;
    } catch (e: any) {
      if (!e.userCancelled) {
        setError(e.message);
      }
      return false;
    }
  };

  const restorePurchases = async () => {
    try {
      setError(null);
      const info = await Purchases.restorePurchases();
      setCustomerInfo(info);
      return true;
    } catch (e: any) {
      setError(e.message);
      return false;
    }
  };

  return {
    offerings,
    customerInfo,
    loading,
    error,
    purchasePackage,
    restorePurchases,
  };
}
