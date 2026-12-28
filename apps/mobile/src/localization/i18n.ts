import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enUS from './resources/en-US/common.json';

const defaultLocale = 'en-US' as const;
const resources = {
  'en-US': {
    common: enUS,
  },
} as const;

type AppLocale = keyof typeof resources;
const appLocales = Object.keys(resources) as AppLocale[];

function matchSupportedLocale(languageTag: string): AppLocale | undefined {
  const normalizedTag = languageTag.trim().replace(/_/g, '-').toLowerCase();
  if (!normalizedTag) return undefined;

  const exactMatch = appLocales.find((locale) => locale.toLowerCase() === normalizedTag);
  if (exactMatch) return exactMatch;

  const languageCode = normalizedTag.split('-')[0];
  return appLocales.find((locale) => locale.toLowerCase().split('-')[0] === languageCode);
}

function getInitialLocale(): AppLocale {
  for (const locale of getLocales()) {
    const match = matchSupportedLocale(locale.languageTag);
    if (match) return match;
  }

  return defaultLocale;
}

void i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLocale(),
  fallbackLng: defaultLocale,
  supportedLngs: appLocales,
  defaultNS: 'common',
  ns: ['common'],
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
});

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof enUS;
    };
  }
}

export default i18n;
