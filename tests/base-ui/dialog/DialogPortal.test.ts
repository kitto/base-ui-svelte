// Ported from mui/base-ui packages/react/src/dialog/portal/DialogPortal.test.tsx @ v1.9.0
// Not ported: 'Suspense integration' (React.lazy and Suspense have no Svelte counterpart).
import { expect, vi, describe, it } from 'vitest';
import { Dialog } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Dialog.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(Dialog.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Dialog.Root open><Part {...partProps} bind:ref /></Dialog.Root>
		`,
	}));

	it('throws a descriptive error when a portaled part is rendered without <Dialog.Portal>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Dialog.Root open>
						<Dialog.Viewport />
					</Dialog.Root>
				`),
			).rejects.toThrow('Base UI: <Dialog.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});
});
