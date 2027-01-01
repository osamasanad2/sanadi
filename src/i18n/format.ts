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
