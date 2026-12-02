// Ported from mui/base-ui packages/utils/src/stringifyLocale.test.ts @ v1.9.0
import { expect, describe, it } from 'vitest';
import { stringifyLocale } from '../../../src/base/utils/stringifyLocale.js';

describe('stringifyLocale', () => {
	it('stringifies Intl locale arguments for cache keys', () => {
		expect(stringifyLocale()).toBe('');
		expect(stringifyLocale('en-US')).toBe('en-US');
		expect(stringifyLocale(new Intl.Locale('fr-FR'))).toBe('fr-FR');
		expect(stringifyLocale(['fr-FR', new Intl.Locale('en-US')])).toBe('fr-FR,en-US');
	});
});
