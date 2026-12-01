#!/usr/bin/env node
// Runs Svelte's official autofixer (@sveltejs/mcp) over Svelte files and fails on any issue.
//
//   node scripts/autofix.mjs                 files changed against origin/main (or BASE_REF)
//   node scripts/autofix.mjs --all           every .svelte / .svelte.ts / .svelte.js under src/
//   node scripts/autofix.mjs a.svelte b.svelte
//
// Issues fail the run. Suggestions are printed; the agent either applies them or answers
// them in the PR note. Where a suggestion conflicts with .upstream/PORTING.md, PORTING.md wins.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { svelteAutofixer } from '@sveltejs/mcp';

const SVELTE_FILE = /\.svelte(\.(ts|js))?$/;
const svelteVersion = JSON.parse(readFileSync('node_modules/svelte/package.json', 'utf8')).version;

function walk(dir) {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});
}

function changedFiles() {
	const base = process.env.BASE_REF ?? 'origin/main';
	try {
		const out = execFileSync(
			'git',
			['diff', '--name-only', '--diff-filter=ACMR', `${base}...HEAD`],
			{
				encoding: 'utf8',
			},
		);
		const uncommitted = execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMR', 'HEAD'], {
			encoding: 'utf8',
		});
		return [...new Set([...out.split('\n'), ...uncommitted.split('\n')])].filter(Boolean);
	} catch {
		console.warn(`Could not diff against ${base}; checking every file under src/.`);
		return walk('src');
	}
}

const args = process.argv.slice(2);
const files = (args.includes('--all') ? walk('src') : args.length ? args : changedFiles()).filter(
	(file) => SVELTE_FILE.test(file) && existsSync(file),
);

let issueCount = 0;
let suggestionCount = 0;
for (const file of files) {
	const result = await svelteAutofixer({
		code: readFileSync(file, 'utf8'),
		filename: file,
		desired_svelte_version: svelteVersion,
		async: false,
	});
	const raw = result.structuredContent ?? result;
	const issues = [...new Set(raw.issues ?? [])];
	const suggestions = [...new Set(raw.suggestions ?? [])];
	if (issues.length || suggestions.length) console.log(`\n${file}`);
	for (const issue of issues) console.log(`  issue: ${issue}`);
	for (const suggestion of suggestions) console.log(`  suggestion: ${suggestion}`);
	issueCount += issues.length;
	suggestionCount += suggestions.length;
}

console.log(
	`\nsvelte-autofixer: ${files.length} file(s), ${issueCount} issue(s), ${suggestionCount} suggestion(s)`,
);
process.exit(issueCount > 0 ? 1 : 0);
