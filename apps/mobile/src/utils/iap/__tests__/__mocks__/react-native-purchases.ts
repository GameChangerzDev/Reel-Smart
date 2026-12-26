export const mockConfigure = jest.fn();
export const mockSetLogLevel = jest.fn();
export const mockGetOfferings = jest.fn();
export const mockGetCustomerInfo = jest.fn().mockResolvedValue({ entitlements: { active: {} } });
export const mockAddCustomerInfoUpdateListener = jest.fn();
export const mockLogIn = jest
  .fn()
  .mockResolvedValue({ customerInfo: { entitlements: { active: {} } } });
export const mockLogOut = jest.fn().mockResolvedValue({
  entitlements: { active: {} },
});
export const mockSetAttributes = jest.fn().mockResolvedValue(undefined);
export const mockPurchasePackage = jest.fn();
export const mockRestorePurchases = jest.fn();
export const mockInvalidateCustomerInfoCache = jest.fn().mockResolvedValue(undefined);

const Purchases = {
  configure: (...args: any[]) => mockConfigure(...args),
  setLogLevel: (...args: any[]) => mockSetLogLevel(...args),
  getOfferings: (...args: any[]) => mockGetOfferings(...args),
  getCustomerInfo: (...args: any[]) => mockGetCustomerInfo(...args),
  addCustomerInfoUpdateListener: (...args: any[]) => mockAddCustomerInfoUpdateListener(...args),
  logIn: (...args: any[]) => mockLogIn(...args),
  setAttributes: (...args: any[]) => mockSetAttributes(...args),
  logOut: (...args: any[]) => mockLogOut(...args),
  purchasePackage: (...args: any[]) => mockPurchasePackage(...args),
  restorePurchases: (...args: any[]) => mockRestorePurchases(...args),
  invalidateCustomerInfoCache: (...args: any[]) => mockInvalidateCustomerInfoCache(...args),
};

export default Purchases;
export const LOG_LEVEL = { INFO: 'INFO' };
export const PRODUCT_CATEGORY = { SUBSCRIPTION: 'SUBSCRIPTION' };
