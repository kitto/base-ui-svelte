// A small replacement for vitest-axe that runs in jsdom and in a real browser.
// vitest-axe loads axe-core through `createRequire`, which browser mode cannot provide.
import axeCore from 'axe-core';
import type { AxeResults, RunOptions } from 'axe-core';

const defaultOptions: RunOptions = {
	rules: {
		// Region and page-level rules need a whole document, not a test fragment.
		region: { enabled: false },
		'landmark-one-main': { enabled: false },
		'page-has-heading-one': { enabled: false },
		// jsdom computes no colors.
		'color-contrast': { enabled: false },
	},
};

export async function axe(container: Element, options: RunOptions = {}): Promise<AxeResults> {
	return axeCore.run(container, { ...defaultOptions, ...options });
}

export function toHaveNoViolations(results: AxeResults) {
	const violations = results.violations ?? [];
	return {
		pass: violations.length === 0,
		message: () =>
			violations.length === 0
				? 'expected accessibility violations, found none'
				: violations
						.map(
							(violation) =>
								`${violation.id}: ${violation.help}\n${violation.nodes
									.map((node) => `  ${node.html}\n  ${node.failureSummary ?? ''}`)
									.join('\n')}`,
						)
						.join('\n\n'),
	};
}
