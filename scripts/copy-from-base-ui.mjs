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
	} else {
		return null;
	}
	for (const candidate of [
		`${sourceTarget}.ts`,
		`${sourceTarget}.tsx`,
		`${sourceTarget}/index.ts`,
	]) {
		if (existsSync(join(baseUiRoot, candidate))) {
			let rel = relative(dirname(target(fromSource)), target(candidate)).replace(/\.ts$/, '.js');
			if (!rel.startsWith('.')) rel = `./${rel}`;
			return rel;
		}
	}
	return null;
}

for (const file of files) {
	const source = readFileSync(join(baseUiRoot, file), 'utf8');
	const out = source.replace(/(from\s+|import\s+)'([^']+)'/g, (whole, lead, specifier) => {
		const rewritten = resolveSpecifier(file, specifier);
		return rewritten ? `${lead}'${rewritten}'` : whole;
	});
	const dest = target(file);
	mkdirSync(dirname(dest), { recursive: true });
	const header = `// Ported from mui/base-ui ${file} @ v${version}\n`;
	writeFileSync(dest, header + out.replace(/^'use client';\n/m, ''));
	const needsHand = /from 'react'|from 'react-dom'|React\./.test(out);
	console.log(`${needsHand ? 'HAND ' : 'ok   '} ${file} -> ${dest}`);
}
