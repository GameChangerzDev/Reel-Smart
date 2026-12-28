# Reel-Smart localization

## Current source locale

The first release source locale is English (United States), `en-US`. No translated locales are included yet. Unsupported device languages fall back to this source.

## In-app strings

- Runtime catalog: `src/localization/resources/<locale>/common.json`
- i18next setup and device-locale resolution: `src/localization/i18n.ts`
- In React components, use `useTranslation('common')` and add user-visible copy to the matching catalog key.
- Keep interpolation values as named variables and keep formatting of dates, numbers, units, and currencies locale-aware when a screen is migrated.

The existing screen copy is not all migrated yet. Translate each screen by moving its user-visible literals into the catalogs; adding a locale file alone does not translate strings that remain hardcoded.

## iOS system strings

Expo's native locale files live under `locales/<locale>.json` and are registered in `app.config.js` under `locales`. Keep permission prompts in those files in sync with the default Info.plist strings and the corresponding Expo config plugin text.

The `expo-localization` plugin's `supportedLocales` list controls which app languages iOS and Android offer in per-app settings. Add a language there only when the app has a reviewed translation.

## App Store listing

The repository currently records the English iOS listing under `store.config.json` → `apple.info.en-US`. When a translation is ready, add a sibling locale entry with the same metadata fields and enter the reviewed values in App Store Connect for that locale. Listing metadata is separate from in-app strings and native permission prompts.
