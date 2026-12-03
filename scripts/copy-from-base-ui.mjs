#!/usr/bin/env node
// Copies framework-free Base UI files into src/base/, keeping Base UI's paths:
//   packages/react/src/<path>  ->  src/base/react/<path>
//   packages/utils/src/<path>  ->  src/base/utils/<path>
// Imports are rewritten to relative `.js` paths. A file that still imports React afterwards is
// reported, because it needs a hand port (usually to a `.svelte.ts` file next to it).
//
//   node scripts/copy-from-base-ui.mjs <base-ui checkout> <packages/...> [more paths]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const [baseUiRoot, ...files] = process.argv.slice(2);
if (!baseUiRoot || files.length === 0) {
	console.error('usage: copy-from-base-ui.mjs <base-ui checkout> <packages/...>...');
	process.exit(2);
}
const version = JSON.parse(
	readFileSync(join(baseUiRoot, 'packages/react/package.json'), 'utf8'),
).version;

function target(sourcePath) {
	const match = sourcePath.match(/^packages\/(react|utils)\/src\/(.+)$/);
	if (!match) throw new Error(`Not a Base UI source path: ${sourcePath}`);
	// Tests go to tests/base-ui/<path>, keeping Base UI's folder layout.
	if (/\.test\.tsx?$/.test(match[2])) {
		return join(
			'tests/base-ui',
			match[1] === 'utils' ? 'utils' : '',
			match[2].replace(/\.tsx$/, '.ts'),
		);
	}
	return join('src/base', match[1], match[2].replace(/\.tsx$/, '.ts'));
}

function resolveSpecifier(fromSource, specifier) {
	let sourceTarget;
	if (specifier.startsWith('@base-ui/utils/')) {
		sourceTarget = `packages/utils/src/${specifier.slice('@base-ui/utils/'.length)}`;
	} else if (specifier.startsWith('@base-ui/react/')) {
		sourceTarget = `packages/react/src/${specifier.slice('@base-ui/react/'.length)}`;
	} else if (specifier.startsWith('.')) {
		sourceTarget = relative(baseUiRoot, resolve(baseUiRoot, dirname(fromSource), specifier));
	} else if (specifier === '#test-utils') {
		let rel = relative(dirname(target(fromSource)), 'tests/utils/index.js');
		if (!rel.startsWith('.')) rel = `./${rel}`;
		return rel;
	} else {
		return null;
	}
	for (const candidate of [
		`${sourceTarget}.ts`,
		`${sourceTarget}.tsx`,
		`${sourceTarget}/index.ts`,
	]) {
		if (existsSync(join(baseUiRoot, candidate))) {
			let dest = target(candidate);
			// Point at our Svelte port when the module was hand-ported to `.svelte.ts`.
			const sveltePort = dest.replace(/\.ts$/, '.svelte.ts');
			if (!existsSync(dest) && existsSync(sveltePort)) dest = sveltePort;
			let rel = relative(dirname(target(fromSource)), dest).replace(/\.ts$/, '.js');
			if (!rel.startsWith('.')) rel = `./${rel}`;
			return rel;
		}
	}
	return null;
}

// `packages/...=<file>` reads the body from <file> (a hand-adapted copy) but resolves imports as
// if it lived at the Base UI path. A <file> ending in `.svelte.ts` lands as `.svelte.ts`.
for (const arg of files) {
	const [file, contentPath] = arg.split('=');
	const source = readFileSync(contentPath ?? join(baseUiRoot, file), 'utf8');
	// Rewrites module specifiers in imports, dynamic imports, `vi.mock` and `vi.importActual`.
	const out = source.replace(
		/(from\s+|import\s+|import\(|mock\(|importActual(?:<[^>]*>)?\()'([^']+)'/g,
		(whole, lead, specifier) => {
			const rewritten = resolveSpecifier(file, specifier);
			return rewritten ? `${lead}'${rewritten}'` : whole;
		},
	);
	let dest = target(file);
	if (contentPath?.endsWith('.svelte.ts')) dest = dest.replace(/\.ts$/, '.svelte.ts');
	// Type-only React usage goes through src/base/shims/react.ts so the body can stay as upstream.
	let shim = relative(dirname(dest), 'src/base/shims/react.js');
	if (!shim.startsWith('.')) shim = `./${shim}`;
	let shimmed = out.replace(
		/^import (?:type )?\* as React from 'react';$/m,
		`import type * as React from '${shim}';`,
	);
	// Some files use React's global types without importing React.
	if (/\bReact\./.test(shimmed) && !/\* as React from/.test(shimmed)) {
		shimmed = `import type * as React from '${shim}';\n${shimmed}`;
	}
	mkdirSync(dirname(dest), { recursive: true });
	const header = contentPath ? '' : `// Ported from mui/base-ui ${file} @ v${version}\n`;
	writeFileSync(dest, header + shimmed.replace(/^'use client';\n/m, ''));
	// Runtime React (hooks, createElement, JSX) still needs a hand port.
	const needsHand =
		/from 'react'|from 'react-dom'|React\.(use[A-Z]\w*|create\w+|forwardRef|memo|Children|cloneElement|isValidElement|Fragment|version)\b/.test(
			shimmed,
		) ||
		file.endsWith('.tsx') ||
		/from '[^']*\/use[A-Z]\w*\.js'/.test(shimmed);
	console.log(`${needsHand ? 'HAND ' : 'ok   '} ${file} -> ${dest}`);
}
