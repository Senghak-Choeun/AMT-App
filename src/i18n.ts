import en from '../locale/en.json';
import kh from '../locale/kh.json';

import type { Locale } from '@/store/useAppStore';

const translations = { en, kh };

// Khmer translations for the request, scholarship, and meeting room booking screens need native review.

export type TranslationKey = keyof typeof en;

export function getTranslations(locale: Locale): Record<TranslationKey, string> {
  return translations[locale];
}
