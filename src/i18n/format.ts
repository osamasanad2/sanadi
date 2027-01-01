import type { Locale } from "@/i18n/messages";

/**
 * Numeral policy (UI P0): Western (Latin) digits everywhere, including the
 * Arabic UI, with consistent thousand separators. Accounting screens must
 * not mix Eastern Arabic digits with Western digits.
 * `nu-latn` pins the numbering system while keeping Arabic month/currency
 * names in the Arabic locale.
 */
function intlLocale(locale: Locale): string {
  return locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: 0
  }).format(value);
}

export function formatMoney(value: number, locale: Locale, currency = "SAR"): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

export function formatDate(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(value));
}

/**
 * One Intl call derives weekday and calendar date from the same instant and
 * time zone, so they can never disagree. The browser supplies its resolved
 * IANA time zone unless a caller passes the office time zone explicitly.
 */
export function formatToday(
  value: Date,
  locale: Locale,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone
  }).format(value);
}
