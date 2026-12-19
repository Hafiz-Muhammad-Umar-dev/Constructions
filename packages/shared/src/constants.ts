export const DEFAULT_LOCALE = 'en';
export const SUPPORTED_LOCALES = ['en', 'ur'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_COUNTRY = 'PK';
export const DEFAULT_CURRENCY = 'PKR';
export const DEFAULT_TIMEZONE = 'Asia/Karachi';

/** Minor-unit multiplier for PKR (1 PKR = 100 paisa). */
export const PKR_MINOR_UNITS = 100;

export const MEETING_DEFAULT_DURATION_MINUTES = 30;

export const PLATFORM_DISCLAIMER =
  'This platform only helps customers discover builders, chat, and schedule meetings. It does not execute construction work, manage on-site activity, procure materials, hire labour, or administer construction contracts.';

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
