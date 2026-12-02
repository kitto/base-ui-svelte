// Ported from mui/base-ui packages/react/src/accordion/panel/AccordionPanel.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Accordion } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

const PANEL_CONTENT = 'This is panel content';

describe('<Accordion.Panel />', () => {
	const { render } = createRenderer();

	// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`.
	function renderToString(_component: unknown, _options?: unknown): Promise<void> {
		throw new Error('renderToString is not implemented in tests/utils yet.');
	}

	describeConformance(Accordion.Panel, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Accordion.Root><Accordion.Item><Part keepMounted {...partProps} bind:ref /></Accordion.Item></Accordion.Root>
		`,
	}));

	it('warns when a panel enables hiddenUntilFound and disables keepMounted', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(
				svelte`
					<script lang="ts">let { panelContent } = $props();</script>
					<Accordion.Root>
						<Accordion.Item>
							<Accordion.Panel hiddenUntilFound keepMounted={false}>{panelContent}</Accordion.Panel>
						</Accordion.Item>
					</Accordion.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT } },
			);

			expect(warnSpy).toHaveBeenCalledWith(
				'Base UI: The `keepMounted={false}` prop on an `Accordion.Panel` is ignored when `hiddenUntilFound` is enabled on the panel or root, since the panel must remain mounted while closed.',
			);
			expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
		} finally {
			warnSpy.mockRestore();
		}
	});

	describe('server-side rendering', () => {
		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('suppresses the initial keyframe animation from inline styles when rendered open', async () => {
			await renderToString(
				svelte`
					<script lang="ts">let { panelContent } = $props();</script>
					{@html '<style>@keyframes panel-slide-down { from { height: 0; } to { height: var(--accordion-panel-height); } }</style>'}
					<Accordion.Root defaultValue={[0]}>
						<Accordion.Item value={0}>
							<Accordion.Header>
								<Accordion.Trigger>Trigger</Accordion.Trigger>
							</Accordion.Header>
							<Accordion.Panel
								data-testid="panel"
								style={{
									animationDuration: '100ms',
									animationName: 'panel-slide-down',
									animationTimingFunction: 'linear',
								}}
							>
								{panelContent}
							</Accordion.Panel>
						</Accordion.Item>
					</Accordion.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT } },
			);

			const panel = screen.getByTestId('panel');

			expect(panel.style.animationName).toBe('none');
			expect(panel.style.animationDuration).toBe('100ms');
		});
	});

	it('passes root keepMounted to closed panels', async () => {
		await render(
			svelte`
				<script lang="ts">let { panelContent } = $props();</script>
				<Accordion.Root keepMounted>
					<Accordion.Item value={0}>
						<Accordion.Header>
							<Accordion.Trigger>Trigger</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Panel>{panelContent}</Accordion.Panel>
					</Accordion.Item>
				</Accordion.Root>
			`,
			{ props: { panelContent: PANEL_CONTENT } },
		);

		expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('hidden');
	});

	it('passes root hiddenUntilFound to closed panels and allows panel overrides', async () => {
		await render(
			svelte`
				<script lang="ts">let { panelContent } = $props();</script>
				<Accordion.Root hiddenUntilFound keepMounted>
					<Accordion.Item value={0}>
						<Accordion.Header>
							<Accordion.Trigger>Trigger 1</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Panel>{panelContent}</Accordion.Panel>
					</Accordion.Item>
					<Accordion.Item value={1}>
						<Accordion.Header>
							<Accordion.Trigger>Trigger 2</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Panel hiddenUntilFound={false} keepMounted={false}>
							Overridden panel
						</Accordion.Panel>
					</Accordion.Item>
				</Accordion.Root>
			`,
			{ props: { panelContent: PANEL_CONTENT } },
		);

		expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
		expect(screen.queryByText('Overridden panel')).toBe(null);
	});

	describe.skipIf(isJSDOM)('CSS transitions', () => {
		it('keeps the closing panel visible until its exit transition completes when switching items', async () => {
			const { user } = await render(svelte`
				{@html '<style>.transition-test-panel { overflow: hidden; height: var(--accordion-panel-height); transition: height 300ms linear; } .transition-test-panel[data-starting-style], .transition-test-panel[data-ending-style] { height: 0; }</style>'}
				<Accordion.Root defaultValue={[0]} multiple={false}>
					<Accordion.Item value={0}>
						<Accordion.Header>
							<Accordion.Trigger>Trigger 1</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Panel class="transition-test-panel" data-testid="panel-1" keepMounted>
							First panel
						</Accordion.Panel>
					</Accordion.Item>

					<Accordion.Item value={1}>
						<Accordion.Header>
							<Accordion.Trigger>Trigger 2</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Panel class="transition-test-panel" data-testid="panel-2" keepMounted>
							Second panel
						</Accordion.Panel>
					</Accordion.Item>
				</Accordion.Root>
			`);

			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
			const panel1 = screen.getByTestId('panel-1');
			const panel2 = screen.getByTestId('panel-2');

			await waitFor(() => {
				expect(panel1.style.getPropertyValue('--accordion-panel-height')).toBe('auto');
			});
			expect(panel1).toHaveAttribute('data-open');

			await user.click(trigger2);

			// The closing panel's mid-transition state is transient, so capture it in one snapshot.
			await waitFor(() => {
				expect({
					panel1EndingStyle: panel1.hasAttribute('data-ending-style'),
					panel1Hidden: panel1.hasAttribute('hidden'),
					panel1HeightInPx: panel1.style
						.getPropertyValue('--accordion-panel-height')
						.endsWith('px'),
					panel2Open: panel2.hasAttribute('data-open'),
				}).toEqual({
					panel1EndingStyle: true,
					panel1Hidden: false,
					panel1HeightInPx: true,
					panel2Open: true,
				});
			});

			await waitFor(() => {
				expect(panel1).toHaveAttribute('hidden');
			});
			expect(panel2).not.toHaveAttribute('hidden');
		});
	});

	// DIVERGENCE: hides and reveals the panel with React's <Activity>, which keeps a subtree's state
	// while unmounting its effects. Svelte has no counterpart.
	describe('React.Activity', () => {
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay open keyframe animations from inline styles when revealing a panel opened by the user', () => {});
	});
});
