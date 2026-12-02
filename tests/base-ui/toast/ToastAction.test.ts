// Ported from mui/base-ui packages/react/src/toast/action/ToastAction.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toast } from '../../../src/index.js';
import type { ToastRootToastObject } from '../../../src/index.js';
import { screen } from '../../utils/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Toast.Action />', () => {
	const { render } = createRenderer();

	const toast: ToastRootToastObject = {
		id: 'test',
		title: 'title',
	};

	describeConformance(Toast.Action, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Toast.Viewport>
    			<Toast.Root toast={{ id: 'test', title: 'title', }}>
    				<Part {...partProps} bind:ref>action</Part>
    			</Toast.Root>
    		</Toast.Viewport>
    	</Toast.Provider>
    `,
	}));

	it('performs an action when clicked', async () => {
		const onClick = vi.fn();

		const AddButton = svelte`
    	<script lang="ts">
		import { Toast } from '../../../src/index.js';
    		let { onClick } = $props();
    		const { add } = Toast.useToastManager();
    	</script>
    	<button type="button" onclick={() =>
            add({
              title: 'title',
              actionProps: {
                children: 'action',
                onclick: onClick,
              },
            })}>add</button>
    `;

		const { user } = await render(
			svelte`
      	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton, onClick } = $props(); </script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<List />
      		</Toast.Viewport>
      		<AddButton {onClick} />
      	</Toast.Provider>
      `,
			{ props: { AddButton, onClick } },
		);

		await user.click(screen.getByRole('button', { name: 'add' }));
		expect(onClick).not.toHaveBeenCalled();

		await user.click(screen.getByTestId('action'));

		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it('forwards actionProps to the button', async () => {
		const { user } = await render(
			svelte`
      	<script lang="ts"> import { List, Button } from './test-utils/index.js'; </script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<List />
      		</Toast.Viewport>
      		<Button />
      	</Toast.Provider>
      `,
		);

		const button = screen.getByRole('button', { name: 'add' });

		await user.click(button);

		expect(screen.getByTestId('action').id).toBe('action');
	});

	it('does not render if it has no children', async () => {
		const AddButton = svelte`
    	<script lang="ts">
		import { Toast } from '../../../src/index.js';
    		const { add } = Toast.useToastManager();
    	</script>
    	<button type="button" onclick={() =>
            add({
              actionProps: {
                children: undefined,
              },
            })}>add</button>
    `;

		const { user } = await render(
			svelte`
      	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton } = $props(); </script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<List />
      		</Toast.Viewport>
      		<AddButton />
      	</Toast.Provider>
      `,
			{ props: { AddButton } },
		);

		const button = screen.getByRole('button', { name: 'add' });
		await user.click(button);

		const actionElement = screen.queryByTestId('action');
		expect(actionElement).toBe(null);
	});

	it('renders content passed through the render prop', async () => {
		await render(
			svelte`
      	<script lang="ts"> let { toast } = $props(); </script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<Toast.Root toast={toast}>
      				<Toast.Action>
      					{#snippet render({ children, ...props })}
      						<button {...props} type="button">render prop action</button>
      					{/snippet}
      				</Toast.Action>
      			</Toast.Root>
      		</Toast.Viewport>
      	</Toast.Provider>
      `,
			{ props: { toast } },
		);

		expect(screen.getByText('render prop action')).not.toBe(null);
	});

	// PORT: a childless render element (`render={<button />}`) is a tag-name `render` here; a render
	// snippet always counts as content, since what it draws is only known once it runs.
	it('does not render a childless render prop when there is no action content', async () => {
		await render(
			svelte`
      	<Toast.Provider>
      		<Toast.Viewport>
      			<Toast.Root toast={{ id: 'test', title: 'title' }}>
      				<Toast.Action render="button" type="button" data-testid="action-render" />
      			</Toast.Root>
      		</Toast.Viewport>
      	</Toast.Provider>
      `,
		);

		expect(screen.queryByTestId('action-render')).toBe(null);
	});

	it('renders the toast action content through a childless render prop', async () => {
		await render(
			svelte`
      	<Toast.Provider>
      		<Toast.Viewport>
      			<Toast.Root toast={{ id: 'test', actionProps: { children: 'Undo' } }}>
      				<Toast.Action render="button" type="button" />
      			</Toast.Root>
      		</Toast.Viewport>
      	</Toast.Provider>
      `,
		);

		expect(screen.getByText('Undo')).not.toBe(null);
	});
});
