// Ported from mui/base-ui packages/react/src/drawer/provider/DrawerProvider.test.tsx @ v1.9.0
import { describe, expect, it } from 'vitest';
import { screen } from '../../utils/index.js';
import { createRenderer, isJSDOM, svelte } from '../../utils/index.js';

const manualDrawer = {};
const missingDrawer = {};

// Test files don't load Node types.
interface NodeProcess {
	getBuiltinModule(id: 'node:v8'): { setFlagsFromString: (flags: string) => void };
	getBuiltinModule(id: 'node:vm'): { runInNewContext: (code: string) => () => void };
}

async function collectGarbage() {
	const nodeProcess = process as unknown as NodeProcess;
	nodeProcess.getBuiltinModule('node:v8').setFlagsFromString('--expose-gc');
	const gc = nodeProcess.getBuiltinModule('node:vm').runInNewContext('gc');

	for (let i = 0; i < 3; i += 1) {
		// eslint-disable-next-line no-await-in-loop
		await new Promise((resolve) => {
			setTimeout(resolve);
		});
		gc();
	}
}

const ProviderControls = svelte`
	<script lang="ts">
			import { useDrawerProviderContext } from '../../../src/base/react/drawer/provider/DrawerProviderContext.svelte.js';
				let { manualDrawer, missingDrawer } = $props();
		const context = useDrawerProviderContext();
	</script>
	<!-- PORT: Base UI's component returns null without a provider. -->
	{#if context}
	<button onclick={() => context.setDrawerOpen(manualDrawer, true)}>Register open</button>
	<button onclick={() => context.setDrawerOpen(manualDrawer, false)}>Register closed</button>
	<button onclick={() => context.removeDrawer(manualDrawer)}>Remove registered</button>
	<button onclick={() => context.removeDrawer(missingDrawer)}>Remove missing</button>
	<button onclick={() => context.visualStateStore.set({ swipeProgress: 0.5, frontmostHeight: 120 })}>Set visual state</button>
	<button onclick={() => context.visualStateStore.set({ swipeProgress: 0 })}>Clear progress</button>
	<button onclick={() => context.visualStateStore.set({ frontmostHeight: 0 })}>Clear height</button>
	<button onclick={() =>
          context.visualStateStore.set({ swipeProgress: Number.NaN, frontmostHeight: Infinity })}>Set invalid visual state</button>
	{/if}
`;

const MultipleDrawers = svelte`
	<script lang="ts">
		let { ...props } = $props();
		const { firstOpen, secondOpen, showSecond } = $derived(props);
	</script>
	<Drawer.Provider>
		<Drawer.IndentBackground data-testid="background" />
		<Drawer.Root open={firstOpen}>First drawer</Drawer.Root>
		{#if showSecond}
			<Drawer.Root open={secondOpen}>Second drawer</Drawer.Root>
		{/if}
	</Drawer.Provider>
`;

const VisualStateCase = svelte`
	<script lang="ts">
		let { ProviderControls, manualDrawer, missingDrawer, ...props } = $props();
	</script>
	<Drawer.Provider>
		{#if props.showIndent}
			<Drawer.Indent data-testid="indent" />
		{/if}
		<ProviderControls {manualDrawer} {missingDrawer} />
	</Drawer.Provider>
`;

describe('<Drawer.Provider />', () => {
	const { render } = createRenderer();

	it('stays active until every open drawer is closed or removed', async () => {
		const { setProps } = await render(MultipleDrawers, {
			props: { firstOpen: false, secondOpen: false, showSecond: true },
		});
		const background = screen.getByTestId('background');

		expect(background).toHaveAttribute('data-inactive', '');

		await setProps({ firstOpen: true, secondOpen: false, showSecond: true });
		expect(background).toHaveAttribute('data-active', '');

		await setProps({ firstOpen: false, secondOpen: true, showSecond: true });
		expect(background).toHaveAttribute('data-active', '');

		await setProps({ firstOpen: false, secondOpen: true, showSecond: false });
		expect(background).toHaveAttribute('data-inactive', '');
	});

	it('ignores redundant registry updates without disturbing active state', async () => {
		const { user } = await render(
			svelte`
      	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { ProviderControls, manualDrawer, missingDrawer } = $props(); </script>
      	<Drawer.Provider>
      		<Drawer.IndentBackground data-testid="background" />
      		<ProviderControls {manualDrawer} {missingDrawer} />
      	</Drawer.Provider>
      `,
			{ props: { ProviderControls, manualDrawer, missingDrawer } },
		);
		const background = screen.getByTestId('background');

		await user.click(screen.getByRole('button', { name: 'Register open' }));
		expect(background).toHaveAttribute('data-active', '');

		await user.click(screen.getByRole('button', { name: 'Register open' }));
		await user.click(screen.getByRole('button', { name: 'Remove missing' }));
		expect(background).toHaveAttribute('data-active', '');

		await user.click(screen.getByRole('button', { name: 'Register closed' }));
		expect(background).toHaveAttribute('data-inactive', '');

		await user.click(screen.getByRole('button', { name: 'Remove registered' }));
		await user.click(screen.getByRole('button', { name: 'Remove registered' }));
		expect(background).toHaveAttribute('data-inactive', '');
	});

	// Forcing GC needs V8 access through Node, so this only runs in jsdom.
	it.skipIf(!isJSDOM)('releases closed drawers once they are removed', async () => {
		const drawerRefs: WeakRef<object>[] = [];

		const RegisterClosedDrawers = svelte`
    	<script lang="ts">
			import { useDrawerProviderContext } from '../../../src/base/react/drawer/provider/DrawerProviderContext.svelte.js';
    		    		let { drawerRefs, WeakRef } = $props();
    		const context = $derived(useDrawerProviderContext()!);
    	</script>
    	<button onclick={() => {
            for (let i = 0; i < 10; i += 1) {
              const drawer = {};
              drawerRefs.push(new WeakRef(drawer));
              context.setDrawerOpen(drawer, false);
              context.removeDrawer(drawer);
            }
          }}>Register closed drawers</button>
    `;

		const { user } = await render(
			svelte`
      	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { RegisterClosedDrawers, drawerRefs, WeakRef } = $props(); </script>
      	<Drawer.Provider>
      		<RegisterClosedDrawers {drawerRefs} {WeakRef} />
      	</Drawer.Provider>
      `,
			{ props: { RegisterClosedDrawers, drawerRefs, WeakRef } },
		);

		await user.click(screen.getByRole('button', { name: 'Register closed drawers' }));
		expect(drawerRefs).toHaveLength(10);

		await collectGarbage();

		expect(drawerRefs.filter((ref) => ref.deref() !== undefined)).toHaveLength(0);
	});

	it('synchronizes and restores visual state on Drawer.Indent', async () => {
		const { user, setProps } = await render(VisualStateCase, {
			props: { showIndent: true, ProviderControls, manualDrawer, missingDrawer },
		});
		const indent = screen.getByTestId('indent');

		await user.click(screen.getByRole('button', { name: 'Set visual state' }));
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0.5');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('120px');

		await user.click(screen.getByRole('button', { name: 'Clear progress' }));
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('120px');

		await user.click(screen.getByRole('button', { name: 'Clear height' }));
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

		await user.click(screen.getByRole('button', { name: 'Set invalid visual state' }));
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

		await user.click(screen.getByRole('button', { name: 'Set visual state' }));
		await setProps({ showIndent: false });
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
	});

	it('allows indent parts to render without a provider', async () => {
		await render(
			svelte`
      	<Drawer.Indent data-testid="indent" />
      	<Drawer.IndentBackground data-testid="background" />
      `,
		);

		expect(screen.getByTestId('indent')).toHaveAttribute('data-inactive', '');
		expect(screen.getByTestId('background')).toHaveAttribute('data-inactive', '');
	});
});
