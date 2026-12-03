// Svelte-only. Base UI's package root is `export * from './<module>'` for every module, so each
// module's `DataAttributes` and `CssVariables` namespaces are also reachable from the root. Ours
// lists the root's exports by hand; this keeps those namespaces, and each module's public types,
// on it.
import { describe, expect, it } from 'vitest';
import * as root from '../src/index.js';
import rootSource from '../src/index.ts?raw';
import map from '../.upstream/map.json';

const modules = import.meta.glob<Record<string, unknown>>('../src/*/index.ts', { eager: true });
const moduleSources = import.meta.glob<string>('../src/*/index.ts', {
	eager: true,
	query: '?raw',
	import: 'default',
});

/** The names a source exports with `export type { … }`, after any `as`. */
function exportedTypeNames(source: string) {
	return [...source.matchAll(/export type \{([^}]*)\}/g)].flatMap((match) =>
		match[1]
			.split(',')
			.map((name) =>
				name
					.trim()
					.split(/\s+as\s+/)
					.pop()!,
			)
			.filter(Boolean),
	);
}

/** Every name the root re-exports, values and types. */
const rootNames = new Set(
	[...rootSource.matchAll(/export (?:type )?\{([^}]*)\}/g)].flatMap((match) =>
		match[1].split(',').map((name) =>
			name
				.trim()
				.replace(/^type\s+/, '')
				.split(/\s+as\s+/)
				.pop()!,
		),
	),
);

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

	// Modules ported at a Base UI version; snapshot modules keep the snapshot's exports until then.
	const ported = Object.values(
		map.modules as Record<string, { ours: string; baseUiVersion: string | null }>,
	)
		.filter((module) => module.baseUiVersion)
		.map((module) => `../${module.ours}/index.ts`);

	it.each(Object.keys(moduleSources).filter((path) => ported.includes(path)))(
		're-exports the public types of %s',
		(path) => {
			const missing = exportedTypeNames(moduleSources[path]).filter((name) => !rootNames.has(name));
			expect(missing).toEqual([]);
		},
	);
});
