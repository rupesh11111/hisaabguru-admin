import type { AppReleasePlatform } from '@/lib/api';

export const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;

/** Numeric, so 1.10.0 > 1.9.0. Mirrors the API's own check. */
export function compareVersions(a: string, b: string) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export const PLATFORMS: {
  key: AppReleasePlatform;
  label: string;
  storeHint: string;
  storePlaceholder: string;
}[] = [
  {
    key: 'android',
    label: 'Android (Play Store)',
    storeHint: 'Leave blank and the app opens its own Play Store page.',
    storePlaceholder: 'market://details?id=com.hisaabguru.app',
  },
  {
    key: 'ios',
    label: 'iOS (App Store)',
    storeHint: 'iOS needs a store link, or the prompt will not show.',
    storePlaceholder: 'https://apps.apple.com/app/id…',
  },
];
