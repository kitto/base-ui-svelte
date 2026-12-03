// Svelte-only. Base UI's package root is `export * from './<module>'` for every module, so each
// module's `DataAttributes` and `CssVariables` namespaces are also reachable from the root. Ours
// lists the root's exports by hand; this keeps those namespaces on it.
import { describe, expect, it } from 'vitest';
import * as root from '../src/index.js';

const modules = import.meta.glob<Record<string, unknown>>('../src/*/index.ts', { eager: true });

describe('package root', () => {
	it.each(Object.keys(modules))('re-exports the attribute namespaces of %s', (path) => {
		const module = modules[path];
		const missing = Object.keys(module)
			.filter((name) => /(?:DataAttributes|CssVariables)$/.test(name))
			.filter((name) => (root as Record<string, unknown>)[name] !== module[name]);
		expect(missing).toEqual([]);
	});

	it('keeps the base-ui-svelte handle aliases on the drawer module', () => {
		const drawer = modules['../src/drawer/index.ts'];
		expect(drawer.createHandle).toBe(drawer.createDrawerHandle);
		expect(drawer.Handle).toBe(drawer.DrawerHandle);
	});
});
