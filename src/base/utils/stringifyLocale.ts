// Ported from mui/base-ui packages/utils/src/stringifyLocale.ts @ v1.9.0
export function stringifyLocale(locale?: Intl.LocalesArgument): string {
	if (Array.isArray(locale)) {
		return locale.map((value) => stringifyLocale(value)).join(',');
	}

	if (locale == null) {
		return '';
	}

	return String(locale);
}
