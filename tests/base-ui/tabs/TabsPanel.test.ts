// Ported from mui/base-ui packages/react/src/tabs/panel/TabsPanel.test.tsx @ v1.9.0
import { afterEach, expect, vi, describe, it } from 'vitest';
import { Tabs } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Tabs.Panel />', () => {
	const { render } = createRenderer();

	describeConformance(Tabs.Panel, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tabs.Root><Part value="1" keepMounted {...partProps} bind:ref /></Tabs.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Tabs.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Tabs.Panel value="1" keepMounted />`)).rejects.toThrow(
				'Base UI: TabsRootContext is missing. Tabs parts must be placed within <Tabs.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe('panels sharing a value', () => {
		it('keeps the surviving registration when a shadowed panel unmounts', async () => {
			const { user } = await render(svelte`
				<script lang="ts">let shadowedMounted = $state(true);</script>
				<button type="button" onclick={() => (shadowedMounted = false)}>unmount shadowed</button>
				<Tabs.Root value="a">
					<Tabs.List>
						<Tabs.Tab value="a">A</Tabs.Tab>
						<Tabs.Tab value="b">B</Tabs.Tab>
					</Tabs.List>
					{#if shadowedMounted}<Tabs.Panel value="b" keepMounted data-testid="shadowed" />{/if}
					<Tabs.Panel value="b" keepMounted data-testid="owner" />
				</Tabs.Root>
			`);

			const tabB = screen.getAllByRole('tab')[1];
			const owner = screen.getByTestId('owner');

			// The last panel to register owns the value.
			expect(tabB).toHaveAttribute('aria-controls', owner.id);

			await user.click(screen.getByRole('button', { name: 'unmount shadowed' }));

			expect(screen.queryByTestId('shadowed')).toBe(null);
			expect(tabB).toHaveAttribute('aria-controls', owner.id);
		});
	});

	it('sets the panel index data attribute', async () => {
		await render(svelte`
			<Tabs.Root defaultValue="one">
				<Tabs.List>
					<Tabs.Tab value="one" />
				</Tabs.List>
				<Tabs.Panel value="one" data-testid="panel" />
			</Tabs.Root>
		`);

		expect(screen.getByTestId('panel')).toHaveAttribute('data-index', '0');
	});

	describe('Suspense integration', () => {
		// DIVERGENCE: suspends a panel child with React's `use` and a Suspense boundary outside the
		// root. Svelte has no Suspense; its async boundaries are experimental and work differently.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('renders a panel that suspends when opened with the boundary outside the root', () => {});
	});

	describe.skipIf(isJSDOM)('animations', () => {
		afterEach(() => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
		});

		it('triggers enter animation via data-starting-style when mounting', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			let transitionFinished = false;
			const notifyTransitionFinished = () => {
				transitionFinished = true;
			};

			const { user } = await render(
				svelte`
					<script lang="ts">let { notifyTransitionFinished } = $props();</script>
					<div>
						{@html '<style>.animation-test-panel { transition: opacity 1ms; } .animation-test-panel[data-starting-style], .animation-test-panel[data-ending-style] { opacity: 0; }</style>'}
						<Tabs.Root defaultValue="one">
							<Tabs.List>
								<Tabs.Tab value="one">One</Tabs.Tab>
								<Tabs.Tab value="two">Two</Tabs.Tab>
							</Tabs.List>
							<Tabs.Panel value="one">Panel one</Tabs.Panel>
							<Tabs.Panel
								class="animation-test-panel"
								data-testid="panel-two"
								ontransitionend={notifyTransitionFinished}
								value="two"
							>
								Panel two
							</Tabs.Panel>
						</Tabs.Root>
					</div>
				`,
				{ props: { notifyTransitionFinished } },
			);

			expect(screen.queryByTestId('panel-two')).toBeNull();

			await user.click(screen.getByRole('tab', { name: 'Two' }));

			await waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(screen.getByTestId('panel-two')).not.toBeNull();
		});

		it('applies data-ending-style before unmount', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const { user } = await render(svelte`
				<div>
					{@html '<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-panel[data-ending-style] { animation: test-anim 100ms; }</style>'}
					<Tabs.Root defaultValue="one">
						<Tabs.List>
							<Tabs.Tab value="one">One</Tabs.Tab>
							<Tabs.Tab value="two">Two</Tabs.Tab>
						</Tabs.List>
						<Tabs.Panel class="animation-test-panel" data-testid="panel-one" value="one">
							Panel one
						</Tabs.Panel>
						<Tabs.Panel value="two">Panel two</Tabs.Panel>
					</Tabs.Root>
				</div>
			`);

			expect(screen.getByTestId('panel-one')).not.toBeNull();

			await user.click(screen.getByRole('tab', { name: 'Two' }));

			await waitFor(() => {
				expect(screen.queryByTestId('panel-one')).toHaveAttribute('data-ending-style');
			});

			await waitFor(() => {
				expect(screen.queryByTestId('panel-one')).toBeNull();
			});
		});
	});
});
