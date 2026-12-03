import { describe, expect, it } from 'vitest';
import { createRenderer, screen, svelte } from '../../utils/index.js';

describe('inline svelte fixtures', () => {
	const { render } = createRenderer();

	it('renders an inline component with library auto-imports and props', async () => {
		const App = svelte`
			<script lang="ts">
				let { label }: { label: string } = $props();
			</script>
			<Dialog.Root>
				<Dialog.Trigger data-testid="trigger">{label}</Dialog.Trigger>
			</Dialog.Root>
		`;
		await render(App, { props: { label: 'Open' } });
		expect(screen.getByTestId('trigger')).toHaveTextContent('Open');
	});

	it('renders a second template from the same file', async () => {
		const App = svelte`<Button data-testid="b">Hi</Button>`;
		await render(App);
		expect(screen.getByTestId('b').tagName).toBe('BUTTON');
	});
});
