// Ported from mui/base-ui packages/react/src/toast/arrow/ToastArrow.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toast } from '../../../src/index.js';
import { screen, waitFor } from '../../utils/index.js';
import { createRenderer, describeConformance, isJSDOM, svelte } from '../../utils/index.js';

describe('<Toast.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Arrow, () => ({
		refInstanceof: window.Element,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Toast.Positioner toast={{ id: 'test', title: 'Toast title', }}>
    			<Part {...partProps} bind:ref />
    		</Toast.Positioner>
    	</Toast.Provider>
    `,
	}));

	it.skipIf(isJSDOM)('mirrors the resolved side of its positioner', async () => {
		const App = svelte`
    	<script lang="ts">
		import { Toast } from '../../../src/index.js';
    		const anchorRef: { current: HTMLButtonElement | null } = { current: null };
    		const toastManagerApi = Toast.useToastManager();
		const { add, toasts } = $derived(toastManagerApi);
    	</script>
    	<button type="button" {@attach (node) => { anchorRef.current = node; return () => { anchorRef.current = null; }; }} style="position: absolute; top: 200px; left: 100px; width: 80px; height: 20px" onclick={() =>
              add({
                title: 'title',
                positionerProps: { anchor: anchorRef.current, side: 'bottom' },
              })}>anchor</button>
    	<Toast.Viewport>
    		{#each toasts as toastItem (toastItem.id)}
    			<Toast.Positioner toast={toastItem}>
    				<Toast.Root toast={toastItem}>
    					<Toast.Arrow data-testid="arrow" />
    					<Toast.Title />
    				</Toast.Root>
    			</Toast.Positioner>
    		{/each}
    	</Toast.Viewport>
    `;

		const { user } = await render(
			svelte`
      	<script lang="ts"> let { App } = $props(); </script>
      	<Toast.Provider>
      		<App />
      	</Toast.Provider>
      `,
			{ props: { App } },
		);

		await user.click(screen.getByRole('button', { name: 'anchor' }));

		const arrow = screen.getByTestId('arrow');
		await waitFor(() => expect(arrow).toHaveAttribute('data-side', 'bottom'));
		expect(arrow).toHaveAttribute('aria-hidden', 'true');
	});

	it('throws a descriptive error when rendered outside <Toast.Positioner>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
          	<Toast.Provider>
          		<Toast.Arrow />
          	</Toast.Provider>
          `,
				),
			).rejects.toThrow(
				'Base UI: ToastPositionerContext is missing. ToastPositioner parts must be placed within <Toast.Positioner>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
