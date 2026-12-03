// Lets a test file declare Svelte components inline, the way Base UI's tests declare JSX:
//
//   const App = svelte`
//     <script lang="ts">let { open = false } = $props();</script>
//     <Dialog.Root {open}>…</Dialog.Root>
//   `;
//
// Each template becomes a virtual `.svelte` module next to the test file, so relative imports in
// its <script> resolve as they would from the test. Library namespaces used as tags (`<Dialog.`,
// `<Menu.`, `<Button`) are imported from src/index.ts automatically. `${}` is not allowed: pass
// values as props.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';

const TAG = /\bsvelte`((?:[^`\\]|\\.)*)`/g;
const SUFFIX = '.inline.svelte';

function libraryExports(root: string): Set<string> {
	const source = readFileSync(resolve(root, 'src/index.ts'), 'utf8');
	const names = new Set<string>();
	for (const match of source.matchAll(/export\s+(?:const|function|class)\s+([A-Za-z0-9_]+)/g)) {
		names.add(match[1]!);
	}
	for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
		for (const part of match[1]!.split(',')) {
			const name = part
				.trim()
				.split(/\s+as\s+/)
				.pop()
				?.trim();
			if (name && !name.startsWith('type ')) names.add(name);
		}
	}
	return names;
}

export function inlineSvelte(): Plugin {
	const sources = new Map<string, string>();
	let root = process.cwd();
	let exportsCache: Set<string> | undefined;

	function withImports(template: string, testFile: string): string {
		exportsCache ??= libraryExports(root);
		const used = new Set<string>();
		for (const match of template.matchAll(/<([A-Z][A-Za-z0-9]*)[\s./>]/g)) {
			if (exportsCache.has(match[1]!)) used.add(match[1]!);
		}
		// Leave names the template imports or declares itself alone.
		for (const name of Array.from(used)) {
			if (
				new RegExp(`(import\\s[^;]*\\b${name}\\b|\\b(let|const|function)\\s+${name}\\b)`).test(
					template,
				)
			) {
				used.delete(name);
			}
		}
		let fromTest = relative(dirname(testFile), resolve(root, 'src/index.ts')).replaceAll('\\', '/');
		if (!fromTest.startsWith('.')) fromTest = `./${fromTest}`;
		const importLine = used.size
			? `\timport { ${[...used].join(', ')} } from '${fromTest.replace(/\.ts$/, '.js')}';\n`
			: '';
		const instanceScript = /<script(?![^>]*\bmodule\b)([^>]*)>/;
		if (instanceScript.test(template)) {
			return template.replace(instanceScript, (tag) => `${tag}\n${importLine}`);
		}
		return `<script lang="ts">\n${importLine}</script>\n${template}`;
	}

	return {
		name: 'inline-svelte',
		enforce: 'pre',
		configResolved(config) {
			root = config.root;
		},
		resolveId(id, importer) {
			if (!id.endsWith(SUFFIX)) return null;
			if (id.startsWith('.') && importer) return resolve(dirname(importer), id);
			// Vite may hand back a root-relative id ("/tests/...") for a module it cached.
			if (!existsSync(dirname(id)) && existsSync(resolve(root, `.${id}`, '..'))) {
				return resolve(root, `.${id}`);
			}
			return id;
		},
		load(id) {
			if (!id.endsWith(SUFFIX)) return null;
			if (!sources.has(id)) {
				// The test file's transform was cached, so re-extract its templates.
				const testFile = id.replace(/\.\d+\.inline\.svelte$/, '.ts');
				if (existsSync(testFile)) extract(readFileSync(testFile, 'utf8'), testFile);
			}
			return sources.get(id) ?? null;
		},
		transform(code, id) {
			// Test files, and the shared suites in tests/conformance.
			const isHost =
				id.endsWith('.test.ts') || /[\\/]tests[\\/]conformance[\\/][^\\/]+\.ts$/.test(id);
			if (!isHost || !code.includes('svelte`')) return null;
			const out = extract(code, id);
			return out ? { code: out, map: null } : null;
		},
	};

	function extract(code: string, id: string): string | null {
		let index = 0;
		const imports: string[] = [];
		const out = code.replace(TAG, (_whole, body: string) => {
			if (body.includes('${')) {
				throw new Error(`${id}: svelte\`\` templates cannot interpolate. Pass values as props.`);
			}
			const virtualId = `${id.replace(/\.ts$/, '')}.${index}${SUFFIX}`;
			sources.set(virtualId, withImports(body.replaceAll('\\`', '`'), id));
			const local = `__InlineSvelte${index}`;
			imports.push(`import ${local} from ${JSON.stringify(virtualId)};`);
			index += 1;
			return local;
		});
		if (index === 0) return null;
		return `${imports.join('\n')}\n${out}`;
	}
}
