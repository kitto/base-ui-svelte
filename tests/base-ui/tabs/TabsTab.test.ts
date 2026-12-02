// Ported from mui/base-ui packages/react/src/tabs/tab/TabsTab.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Tabs } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
} from '../../utils/index.js';

// Svelte: the upstream component recreates its merged host ref on every render. Here the
// anchor's own attachment reads every prop, so it is recreated whenever any prop changes.
const UnstableRefTab = svelte`
	<script lang="ts">let { children, ...rest } = $props();</script>
	<a
		{...rest}
		{@attach () => {
			void { ...rest };
		}}
	>{@render children?.()}</a>
`;

const TwoTabs = svelte`
	<script lang="ts">let { onValueChange, disabledSecond } = $props();</script>
	<Tabs.Root defaultValue={0} {onValueChange}>
		<Tabs.List activateOnFocus>
			<Tabs.Tab value={0}>One</Tabs.Tab>
			<Tabs.Tab value={1} disabled={disabledSecond}>Two</Tabs.Tab>
		</Tabs.List>
	</Tabs.Root>
`;

describe('<Tabs.Tab />', () => {
	const { render } = createRenderer();

	describeConformance(Tabs.Tab, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tabs.Root><Tabs.List><Part value="1" {...partProps} bind:ref /></Tabs.List></Tabs.Root>
		`,
	}));

	describe('prop: nativeButton', () => {
		it('renders as an anchor and toggles selection when `nativeButton` is false', async () => {
			const { user } = await render(svelte`
				<Tabs.Root defaultValue="overview">
					<Tabs.List>
						<Tabs.Tab nativeButton={false} value="overview">
							{#snippet render({ children, ...props })}
								<a {...props} href="#overview">{@render children?.()}</a>
							{/snippet}
							Overview
						</Tabs.Tab>
						<Tabs.Tab nativeButton={false} value="details">
							{#snippet render({ children, ...props })}
								<a {...props} href="#details">{@render children?.()}</a>
							{/snippet}
							Details
						</Tabs.Tab>
					</Tabs.List>
				</Tabs.Root>
			`);

			const tabs = screen.getAllByRole('tab');
			expect(tabs[0].tagName).toBe('A');
			expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
			expect(tabs[1]).toHaveAttribute('aria-selected', 'false');

			await user.click(tabs[1]);

			expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
			expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
		});

		// DIVERGENCE: renders react-router's `Link`. There is no Svelte counterpart to port; the case
		// above covers rendering an anchor.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('renders a react-router Link', () => {});

		it('settles when the rendered component recreates its merged ref', async () => {
			await render(
				svelte`
					<script lang="ts">let { UnstableRefTab } = $props();</script>
					<Tabs.Root defaultValue="overview">
						<Tabs.List>
							<Tabs.Tab nativeButton={false} value="overview">
								{#snippet render({ children, ...props })}
									<UnstableRefTab {...props} href="#overview">{@render children?.()}</UnstableRefTab>
								{/snippet}
								Overview
							</Tabs.Tab>
							<Tabs.Tab nativeButton={false} value="details">
								{#snippet render({ children, ...props })}
									<UnstableRefTab {...props} href="#details">{@render children?.()}</UnstableRefTab>
								{/snippet}
								Details
							</Tabs.Tab>
						</Tabs.List>
					</Tabs.Root>
				`,
				{ props: { UnstableRefTab } },
			);

			expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1]);
		});
	});

	it('throws a descriptive error when rendered outside <Tabs.List>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Tabs.Root>
						<Tabs.Tab value="1" />
					</Tabs.Root>
				`),
			).rejects.toThrow(
				'Base UI: TabsListContext is missing. TabsList parts must be placed within <Tabs.List>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe('pointer interaction', () => {
		it('does not re-commit the value when the active tab is pressed', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(TwoTabs, { props: { onValueChange: handleValueChange } });

			const [firstTab] = screen.getAllByRole('tab');
			await user.pointer({ keys: '[MouseLeft]', target: firstTab });

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(firstTab).toHaveAttribute('aria-selected', 'true');
		});

		it('does not activate a disabled tab that is pressed and focused', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(TwoTabs, {
				props: { onValueChange: handleValueChange, disabledSecond: true },
			});

			const [firstTab, secondTab] = screen.getAllByRole('tab');
			await user.pointer({ keys: '[MouseLeft]', target: secondTab });
			// Disabled tabs stay focusable, and `activateOnFocus` must not select them.
			await act(async () => {
				secondTab.focus();
			});

			expect(secondTab).toHaveFocus();
			expect(handleValueChange).not.toHaveBeenCalled();
			expect(firstTab).toHaveAttribute('aria-selected', 'true');
			expect(secondTab).toHaveAttribute('aria-selected', 'false');
		});

		it('does not activate a tab focused by a held secondary-button press', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(TwoTabs, { props: { onValueChange: handleValueChange } });

			const [, secondTab] = screen.getAllByRole('tab');
			await user.pointer({ keys: '[MouseRight>]', target: secondTab });
			await act(async () => {
				secondTab.focus();
			});

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(secondTab).toHaveAttribute('aria-selected', 'false');
		});

		it('activates on focus again once a secondary-button press has ended', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(TwoTabs, { props: { onValueChange: handleValueChange } });

			const [firstTab, secondTab] = screen.getAllByRole('tab');
			await user.pointer({ keys: '[MouseRight]', target: secondTab });

			expect(handleValueChange).not.toHaveBeenCalled();

			await act(async () => {
				firstTab.focus();
			});
			await user.keyboard('{ArrowRight}');

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(secondTab).toHaveAttribute('aria-selected', 'true');
		});

		it('activates on focus again once a secondary-button press is cancelled', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(TwoTabs, { props: { onValueChange: handleValueChange } });

			const [firstTab, secondTab] = screen.getAllByRole('tab');
			fireEvent.pointerDown(secondTab, { button: 2 });
			fireEvent.pointerCancel(secondTab);

			await act(async () => {
				firstTab.focus();
			});
			await user.keyboard('{ArrowRight}');

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(secondTab).toHaveAttribute('aria-selected', 'true');
		});
	});

	describe('keyboard activation', () => {
		it.each([
			['Enter', '{Enter}'],
			['Space', ' '],
		])('activates the focused tab with %s when `activateOnFocus` is false', async (_label, key) => {
			const { user } = await render(svelte`
				<Tabs.Root defaultValue={0}>
					<Tabs.List>
						<Tabs.Tab value={0}>One</Tabs.Tab>
						<Tabs.Tab value={1}>Two</Tabs.Tab>
					</Tabs.List>
				</Tabs.Root>
			`);

			const [firstTab, secondTab] = screen.getAllByRole('tab');
			await act(async () => {
				firstTab.focus();
			});
			await user.keyboard('{ArrowRight}');

			expect(secondTab).toHaveFocus();
			expect(secondTab).toHaveAttribute('aria-selected', 'false');

			await user.keyboard(key);

			expect(secondTab).toHaveAttribute('aria-selected', 'true');
			expect(firstTab).toHaveAttribute('aria-selected', 'false');
		});
	});

	describe('state', () => {
		it.skipIf(isJSDOM)('exposes tab activation direction through the render prop', async () => {
			const tabRenderMock = vi.fn();

			const { setProps } = await render(
				svelte`
					<script lang="ts">let { value, tabRenderMock } = $props();</script>
					<Tabs.Root {value}>
						<Tabs.List>
							<Tabs.Tab value={0}>
								{#snippet render({ children, ...props }, state)}
									{tabRenderMock({ value: 0, ...state })}
									<button {...props}>{@render children?.()}</button>
								{/snippet}
								Tab 0
							</Tabs.Tab>
							<Tabs.Tab value={1}>
								{#snippet render({ children, ...props }, state)}
									{tabRenderMock({ value: 1, ...state })}
									<button {...props}>{@render children?.()}</button>
								{/snippet}
								Tab 1
							</Tabs.Tab>
						</Tabs.List>
					</Tabs.Root>
				`,
				{ props: { value: 0, tabRenderMock } },
			);

			tabRenderMock.mockClear();

			await setProps({ value: 1 });

			expect(
				tabRenderMock.mock.calls.some(
					([state]) =>
						state.value === 1 && state.active === true && state.tabActivationDirection === 'right',
				),
			).toBe(true);
		});
	});
});
