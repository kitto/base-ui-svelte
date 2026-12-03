// Ported from mui/base-ui packages/react/src/toast/positioner/ToastPositioner.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toast } from '../../../src/index.js';
import type { ToastRootToastObject } from '../../../src/index.js';
import { act, screen, waitFor } from '../../utils/index.js';
import { createRenderer, describeConformance, isJSDOM, svelte } from '../../utils/index.js';

const toast: ToastRootToastObject = {
	id: 'test',
	title: 'Toast title',
};

describe('<Toast.Positioner />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Positioner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Part toast={{ id: 'test', title: 'Toast title' }} {...partProps} bind:ref />
    	</Toast.Provider>
    `,
	}));

	const AnchoredList = svelte`
		<script lang="ts">
		import { Toast } from '../../../src/index.js';
		const toastManagerList = Toast.useToastManager();
		</script>
  	{#each toastManagerList.toasts as toastItem (toastItem.id)}
  		<Toast.Positioner toast={toastItem} data-testid={toastItem.id}>
  			<Toast.Root toast={toastItem}>
  				<Toast.Title />
  			</Toast.Root>
  		</Toast.Positioner>
  	{/each}
  `;

	const AddButton = svelte`
  	<script lang="ts">
		import { Toast } from '../../../src/index.js';
  		let { ...props } = $props();
  		const { add } = Toast.useToastManager();
  	</script>
  	<button type="button" onclick={() => add({ title: 'title', ...props.options })}>add</button>
  `;

	it.skipIf(isJSDOM)('positions an anchored toast against its anchor element', async () => {
		const App = svelte`
    	<script lang="ts">
		import { Toast } from '../../../src/index.js';
    		let { AnchoredList } = $props();
    		const anchorRef: { current: HTMLButtonElement | null } = { current: null };
    		const { add } = Toast.useToastManager();
    	</script>
    	<button type="button" {@attach (node) => { anchorRef.current = node; return () => { anchorRef.current = null; }; }} style="position: absolute; top: 200px; left: 100px; width: 80px; height: 20px" onclick={() =>
              add({
                id: 'anchored',
                title: 'title',
                positionerProps: { anchor: anchorRef.current, side: 'bottom', sideOffset: 8 },
              })}>anchor</button>
    	<Toast.Viewport>
    		<AnchoredList />
    	</Toast.Viewport>
    `;

		const { user } = await render(
			svelte`
      	<script lang="ts"> let { App, AnchoredList } = $props(); </script>
      	<Toast.Provider>
      		<App {AnchoredList} />
      	</Toast.Provider>
      `,
			{ props: { App, AnchoredList } },
		);

		const anchor = screen.getByRole('button', { name: 'anchor' });
		await user.click(anchor);

		const positioner = screen.getByTestId('anchored');
		await waitFor(() => expect(positioner).toHaveAttribute('data-side', 'bottom'));

		const anchorRect = anchor.getBoundingClientRect();
		await waitFor(() => {
			expect(positioner.getBoundingClientRect().top).toBeCloseTo(anchorRect.bottom + 8, 0);
		});
	});

	it('falls back to the viewport when no anchor is provided', async () => {
		const { user } = await render(
			svelte`
      	<script lang="ts"> let { AnchoredList, AddButton } = $props(); </script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<AnchoredList />
      		</Toast.Viewport>
      		<AddButton options={{ id: 'unanchored' }} />
      	</Toast.Provider>
      `,
			{ props: { AnchoredList, AddButton } },
		);

		await user.click(screen.getByRole('button', { name: 'add' }));

		const positioner = screen.getByTestId('unanchored');
		// An unanchored positioner still renders, with the defaults applied.
		expect(positioner).toHaveAttribute('data-side', 'top');
		expect(positioner).toHaveAttribute('data-align', 'center');
		expect(positioner).toHaveTextContent('title');
	});

	it('lets positioner props override the ones carried on the toast', async () => {
		const OverridingList = svelte`
		<script lang="ts">
		import { Toast } from '../../../src/index.js';
		const toastManagerList = Toast.useToastManager();
		</script>
    	{#each toastManagerList.toasts as toastItem (toastItem.id)}
    		<Toast.Positioner toast={toastItem} data-testid="positioner" side="left">
    			<Toast.Root toast={toastItem}>
    				<Toast.Title />
    			</Toast.Root>
    		</Toast.Positioner>
    	{/each}
    `;

		const { user } = await render(
			svelte`
      	<script lang="ts"> let { OverridingList, AddButton } = $props(); </script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<OverridingList />
      		</Toast.Viewport>
      		<AddButton options={{ positionerProps: { side: 'bottom', align: 'end' } }} />
      	</Toast.Provider>
      `,
			{ props: { OverridingList, AddButton } },
		);

		await user.click(screen.getByRole('button', { name: 'add' }));

		const positioner = screen.getByTestId('positioner');
		expect(positioner).toHaveAttribute('data-side', 'left');
		// Props not set on the element still come from the toast.
		expect(positioner).toHaveAttribute('data-align', 'end');
	});

	describe('--toast-index', () => {
		const { render: renderFakeTimers, clock } = createRenderer();

		clock.withFakeTimers();

		it('keeps the DOM index while a toast animates out', async () => {
			const manager = Toast.createToastManager();

			await renderFakeTimers(
				svelte`
        	<script lang="ts"> let { manager, AnchoredList } = $props(); </script>
        	<Toast.Provider toastManager={manager} timeout={0}>
        		<Toast.Viewport>
        			<AnchoredList />
        		</Toast.Viewport>
        	</Toast.Provider>
        `,
				{ props: { manager, AnchoredList } },
			);

			await act(async () => {
				manager.add({ id: 'oldest', title: 'oldest' });
			});
			await act(async () => {
				manager.add({ id: 'newest', title: 'newest' });
			});

			const newest = screen.getByTestId('newest');
			const oldest = screen.getByTestId('oldest');

			expect(newest.style.getPropertyValue('--toast-index')).toBe('0');
			expect(oldest.style.getPropertyValue('--toast-index')).toBe('1');

			await act(async () => manager.close('newest'));

			// The closing toast is excluded from the visible stack, but it must keep a
			// real index while it animates out rather than collapsing to `-1`.
			expect(newest.style.getPropertyValue('--toast-index')).toBe('0');
			expect(oldest.style.getPropertyValue('--toast-index')).toBe('0');
		});
	});

	it('throws a descriptive error when rendered outside <Toast.Provider>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
      	<script lang="ts"> let { toast } = $props(); </script>
      	<Toast.Positioner toast={toast} />
      `,
					{ props: { toast } },
				),
			).rejects.toThrow('Base UI: useToastManager must be used within <Toast.Provider>.');
		} finally {
			errorSpy.mockRestore();
		}
	});
});
