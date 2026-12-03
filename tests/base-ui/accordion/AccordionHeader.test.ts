// Ported from mui/base-ui packages/react/src/accordion/header/AccordionHeader.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Accordion } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Accordion.Header />', () => {
	const { render } = createRenderer();

	it('throws when rendered outside an Accordion.Item', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Accordion.Header />`)).rejects.toThrow(
				'Base UI: AccordionItemContext is missing. Accordion parts must be placed within <Accordion.Item>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describeConformance(Accordion.Header, () => ({
		render,
		refInstanceof: window.HTMLHeadingElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Accordion.Root><Accordion.Item><Part {...partProps} bind:ref /></Accordion.Item></Accordion.Root>
		`,
	}));
});
