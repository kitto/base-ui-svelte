// Ported from mui/base-ui packages/react/src/switch/thumb/SwitchThumb.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Switch } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Switch.Thumb />', () => {
	const { render } = createRenderer();

	// Base UI provides a hand-made context with every flag false; a default Root provides the same.
	describeConformance(Switch.Thumb, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Switch.Root><Part {...partProps} bind:ref /></Switch.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Switch.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Switch.Thumb />`)).rejects.toThrow(
				'Base UI: SwitchRootContext is missing. Switch parts must be placed within <Switch.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
