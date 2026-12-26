/** Shared by the full paywall and the upgrade sheet so both show the same facts. */
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';

export const TERMS_URL = 'https://reel-smart.com/terms';
export const PRIVACY_URL = 'https://reel-smart.com/privacy-policy';

// Google Play restricts selling an in-app subscription through our own card checkout.
// Turn this on only after enrolling in one of Google's alternative billing programs.
export const STRIPE_IN_APP_ENABLED = false;

export type Plan = 'annual' | 'monthly';

export function findAnnualPkg(packages: any[]) {
  return (
    packages.find(
      (p) => p.packageType === 'ANNUAL' || p.product?.identifier?.toLowerCase().includes('annual')
    ) ?? null
  );
}

export function findMonthlyPkg(packages: any[]) {
  return (
    packages.find(
      (p) => p.packageType === 'MONTHLY' || p.product?.identifier?.toLowerCase().includes('monthly')
    ) ?? null
  );
}

/** The plan actually on offer, so the highlighted card is always the one charged. */
export function resolvePlan(packages: any[], wanted: Plan) {
  const annualPkg = findAnnualPkg(packages);
  const monthlyPkg = findMonthlyPkg(packages);
  const plan: Plan | null =
    wanted === 'annual' && annualPkg
      ? 'annual'
      : monthlyPkg
        ? 'monthly'
        : annualPkg
          ? 'annual'
          : null;
  const selectedPkg = plan === 'annual' ? annualPkg : plan === 'monthly' ? monthlyPkg : null;
  return { annualPkg, monthlyPkg, plan, selectedPkg };
}

/** Whole-percent saving of annual over 12 monthly payments, never rounded up. */
export function annualSavingsPercent(annualPkg: any, monthlyPkg: any): number | null {
  const annual = annualPkg?.product;
  const monthly = monthlyPkg?.product;
  if (typeof annual?.price !== 'number' || typeof monthly?.price !== 'number') return null;
  if (annual.currencyCode !== monthly.currencyCode || monthly.price <= 0) return null;
  const percent = Math.floor((1 - annual.price / (monthly.price * 12)) * 100);
  return percent > 0 ? percent : null;
}

/** Monthly equivalent in the store's own currency, or '' when it can't be shown honestly. */
export function annualPerMonth(pkg: any): string {
  const product = pkg?.product;
  if (product?.pricePerMonthString) return `${product.pricePerMonthString}/mo`;
  if (typeof product?.price !== 'number' || !product.currencyCode) return '';
  try {
    const amount = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: product.currencyCode,
    }).format(product.price / 12);
    return `${amount}/mo`;
  } catch {
    return '';
  }
}

function trialLabel(count: unknown, unit: unknown): string {
  const name = String(unit ?? '').toLowerCase();
  return typeof count === 'number' && ['day', 'week', 'month', 'year'].includes(name)
    ? `${count}-${name} free trial`
    : 'free trial';
}

const ELIGIBLE = 2; // Purchases.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE

/**
 * Free-trial wording per product identifier, only for trials this user can get.
 * Google Play returns only offers the account is eligible for. Apple returns the
 * offer to everyone, so eligibility is asked separately; unknown means no trial.
 */
export function useTrialLabels(
  packages: any[],
  active: boolean,
  userId?: string
): Record<string, string> {
  const offered: Record<string, string> = {};
  for (const { product } of packages) {
    if (!product?.identifier) continue;
    if (Platform.OS === 'android') {
      const phase = product.defaultOption?.freePhase;
      if (phase) {
        offered[product.identifier] = trialLabel(
          phase.billingPeriod?.value * (phase.billingCycleCount || 1),
          phase.billingPeriod?.unit
        );
      }
    } else if (product.introPrice?.price === 0) {
      offered[product.identifier] = trialLabel(
        product.introPrice.periodNumberOfUnits,
        product.introPrice.periodUnit
      );
    }
  }

  const ids = Object.keys(offered);
  const key = active && Platform.OS === 'ios' && ids.length ? `${userId}|${ids.join('|')}` : '';
  const [eligible, setEligible] = useState<{ key: string; ids: string[] }>({ key: '', ids: [] });

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const asked = key.split('|').slice(1);
    Promise.resolve()
      .then(() => Purchases.checkTrialOrIntroductoryPriceEligibility(asked))
      .then((result) => {
        if (cancelled) return;
        setEligible({ key, ids: asked.filter((id) => result?.[id]?.status === ELIGIBLE) });
      })
      .catch((error) => console.warn('[Paywall] Could not check trial eligibility:', error));
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (Platform.OS === 'android') return offered;
  if (!key || eligible.key !== key) return {};
  return Object.fromEntries(eligible.ids.map((id) => [id, offered[id]]));
}

/** What will be billed, stated next to the purchase button. */
export function chargeSummary(price: string, plan: Plan, trial?: string): string {
  const billed = `${price} per ${plan === 'annual' ? 'year' : 'month'}`;
  return trial
    ? `${trial[0].toUpperCase()}${trial.slice(1)}, then ${billed}. Auto-renews. Cancel anytime.`
    : `${billed}. Auto-renews. Cancel anytime.`;
}

/** Records one impression for each time a purchase screen is shown with plans loaded. */
export function usePaywallImpression(paywallId: string, shown: boolean, plansLoaded: boolean) {
  const tracked = useRef(false);
  useEffect(() => {
    if (!shown) {
      tracked.current = false;
      return;
    }
    if (!plansLoaded || tracked.current) return;
    tracked.current = true;
    Promise.resolve()
      .then(() => Purchases.trackCustomPaywallImpression({ paywallId }))
      .catch((error) => console.warn('[Paywall] Could not record impression:', error));
  }, [paywallId, shown, plansLoaded]);
}
