// Ported from mui/base-ui packages/react/src/drawer/indent/DrawerIndent.test.tsx @ v1.9.0
import { describe, expect, it } from 'vitest';
import { screen } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';

const TestCase = svelte`
	<script lang="ts">
		let { ...props } = $props();
		const { open } = $derived(props);
	</script>
	<Drawer.Provider>
		<Drawer.IndentBackground data-testid="bg" />
		<Drawer.Indent data-testid="indent">
			<Drawer.Root open={open}>
				<Drawer.Trigger>Open</Drawer.Trigger>
			</Drawer.Root>
		</Drawer.Indent>
	</Drawer.Provider>
`;

describe('<Drawer.Indent />', () => {
	const { render } = createRenderer();

	it('sets data-active when any drawer is open', async () => {
		const { setProps } = await render(TestCase, { props: { open: false } });

		expect(screen.getByTestId('indent')).toHaveAttribute('data-inactive', '');
		expect(screen.getByTestId('indent')).not.toHaveAttribute('data-active');

		await setProps({ open: true });

		expect(screen.getByTestId('indent')).toHaveAttribute('data-active', '');
		expect(screen.getByTestId('indent')).not.toHaveAttribute('data-inactive');
		expect(screen.getByTestId('bg')).toHaveAttribute('data-active', '');
	});
});
