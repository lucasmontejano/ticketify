// Re-export from i18n — use useLanguage() hook for locale-aware strings
export { dictionaries, type Strings, type Locale } from '@/lib/i18n';

// Legacy export: pt-BR strings for backwards compatibility
import { dictionaries } from '@/lib/i18n';
export const strings = dictionaries['pt-BR'];
export type StringKeys = typeof strings;
