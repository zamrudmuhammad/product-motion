export interface CurrencyOption {
	code: string;
	label: string;
	locale: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
	{ code: "IDR", label: "IDR — Rupiah", locale: "id-ID" },
	{ code: "USD", label: "USD — US Dollar", locale: "en-US" },
	{ code: "EUR", label: "EUR — Euro", locale: "de-DE" },
	{ code: "GBP", label: "GBP — British Pound", locale: "en-GB" },
	{ code: "JPY", label: "JPY — Japanese Yen", locale: "ja-JP" },
	{ code: "SGD", label: "SGD — Singapore Dollar", locale: "en-SG" },
	{ code: "MYR", label: "MYR — Ringgit", locale: "ms-MY" },
];

export const DEFAULT_CURRENCY = "IDR";

/** Whole-unit currencies (no cents) render without decimals. */
const NO_DECIMAL_CURRENCIES = new Set(["IDR", "JPY"]);

export function formatPrice(
	value: number | undefined,
	currencyCode?: string,
): string {
	if (value == null || Number.isNaN(value)) return "";
	const code = currencyCode || DEFAULT_CURRENCY;
	const option = CURRENCY_OPTIONS.find((c) => c.code === code);
	try {
		return new Intl.NumberFormat(option?.locale ?? "en-US", {
			style: "currency",
			currency: code,
			maximumFractionDigits: NO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
		}).format(value);
	} catch {
		return `${code} ${value}`;
	}
}
