// Ported from mui/base-ui packages/react/src/toast/content/ToastContent.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Toast } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';
import { fireEvent, screen } from '../../utils/index.js';

// PORT: React Testing Library's fireEvent.mouseEnter and mouseLeave also fire mouseover and
// mouseout, which React's onMouseEnter and onMouseLeave listen to. DOM Testing Library's do not.
function fireMouseEnter(element: Element, init?: MouseEventInit) {
	fireEvent.mouseEnter(element, init);
	fireEvent.mouseOver(element, init);
}

describe('<Toast.Content />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Content, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Toast.Viewport>
    			<Toast.Root toast={{ id: 'test', title: 'Toast title', }}>
    				<Part {...partProps} bind:ref />
    			</Toast.Root>
    		</Toast.Viewport>
    	</Toast.Provider>
    `,
	}));

	const App = svelte`
  	<script lang="ts">
		import { Toast } from '../../../src/index.js';
  		const toastManagerApi = Toast.useToastManager();
		const { toasts, add } = $derived(toastManagerApi);
  		let count = $state.raw(0);
  		const setCount = (next: any) => { count = typeof next === 'function' ? next(count) : next; };
  	</script>
  	<button type="button" onclick={() => {
            const next = count + 1;
            setCount(next);
            add({ title: 'toast-' + (next) });
          }}>add</button>
  	<Toast.Viewport data-testid="viewport">
  		{#each toasts as toastItem (toastItem.id)}
  			<Toast.Root toast={toastItem}>
  				<Toast.Content data-testid="content-{toastItem.title}">
  					<Toast.Title />
  				</Toast.Content>
  			</Toast.Root>
  		{/each}
  	</Toast.Viewport>
  `;

	it('marks content behind the frontmost toast with data-behind', async () => {
		await render(
			svelte`
      	<script lang="ts"> let { App } = $props(); </script>
      	<Toast.Provider>
      		<App />
      	</Toast.Provider>
      `,
			{ props: { App } },
		);

		const addButton = screen.getByRole('button', { name: 'add' });
		fireEvent.click(addButton);
		fireEvent.click(addButton);

		// The newest toast is at the front; the older one sits behind it.
		expect(screen.getByTestId('content-toast-2')).not.toHaveAttribute('data-behind');
		expect(screen.getByTestId('content-toast-1')).toHaveAttribute('data-behind');
	});

	it('reflects the expanded state when the viewport is hovered', async () => {
		await render(
			svelte`
      	<script lang="ts"> let { App } = $props(); </script>
      	<Toast.Provider>
      		<App />
      	</Toast.Provider>
      `,
			{ props: { App } },
		);

		fireEvent.click(screen.getByRole('button', { name: 'add' }));

		const content = screen.getByTestId('content-toast-1');
		expect(content).not.toHaveAttribute('data-expanded');

		fireMouseEnter(screen.getByTestId('viewport'));
		expect(content).toHaveAttribute('data-expanded');
	});
});
