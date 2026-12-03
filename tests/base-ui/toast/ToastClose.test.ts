// Ported from mui/base-ui packages/react/src/toast/close/ToastClose.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Toast } from '../../../src/index.js';
import { act, screen } from '../../utils/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Toast.Close />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Close, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Toast.Viewport>
    			<Toast.Root toast={{ id: 'test', title: 'title', }}>
    				<Part {...partProps} bind:ref />
    			</Toast.Root>
    		</Toast.Viewport>
    	</Toast.Provider>
    `,
	}));

	it('closes the toast when clicked', async () => {
		const { user } = await render(
			svelte`
      	<script lang="ts"> import { List, Button } from './test-utils/index.js'; </script>
      	<Toast.Provider>
      		<Toast.Viewport data-testid="viewport">
      			<List />
      		</Toast.Viewport>
      		<Button />
      	</Toast.Provider>
      `,
		);

		const button = screen.getByRole('button', { name: 'add' });
		const viewport = screen.getByTestId('viewport');

		await user.click(button);

		expect(screen.getByTestId('title')).not.toBe(null);

		await act(async () => {
			viewport.focus();
		});

		const closeButton = screen.getByRole('button', { name: 'close-press' });

		await user.click(closeButton);

		expect(screen.queryByTestId('title')).toBe(null);
	});
});
