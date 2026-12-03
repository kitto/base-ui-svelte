// Ported from mui/base-ui packages/react/src/drawer/indent-background/DrawerIndentBackground.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { screen } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';

const TestCase = svelte`
	<script lang="ts">
		let { ...props } = $props();
		const { open } = $derived(props);
	</script>
	<Drawer.Provider>
		<Drawer.IndentBackground data-testid="bg" />
		<Drawer.Root open={open}>
			<Drawer.Trigger>Open</Drawer.Trigger>
		</Drawer.Root>
	</Drawer.Provider>
`;

describe('<Drawer.IndentBackground />', () => {
	const { render } = createRenderer();

	it('sets data-active when any drawer is open', async () => {
		const { setProps } = await render(TestCase, { props: { open: false } });

		const background = screen.getByTestId('bg');

		expect(background.getAttribute('data-inactive')).toBe('');
		expect(background.getAttribute('data-active')).toBeNull();

		await setProps({ open: true });

		expect(background.getAttribute('data-active')).toBe('');
		expect(background.getAttribute('data-inactive')).toBeNull();
	});
});
