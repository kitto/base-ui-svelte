// Ported from mui/base-ui packages/react/src/accordion/root/AccordionRoot.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Accordion } from '../../../src/index.js';
import type { AccordionRootChangeEventDetails } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';

const PANEL_CONTENT_1 = 'Panel contents 1';
const PANEL_CONTENT_2 = 'Panel contents 2';

// Svelte: one item with a header, trigger and panel. Root and item props are passed in, since
// svelte`` templates cannot interpolate.
const SingleItem = svelte`
	<script lang="ts">
		let { rootProps = {}, itemProps = {}, triggerProps = {}, panelProps = {}, panelContent } = $props();
	</script>
	<Accordion.Root {...rootProps}>
		<Accordion.Item {...itemProps}>
			<Accordion.Header>
				<Accordion.Trigger {...triggerProps}>Trigger 1</Accordion.Trigger>
			</Accordion.Header>
			<Accordion.Panel {...panelProps}>{panelContent}</Accordion.Panel>
		</Accordion.Item>
	</Accordion.Root>
`;

// Svelte: two items with values `item1` and `item2`.
const TwoItems = svelte`
	<script lang="ts">
		let {
			rootProps = {},
			item1Props = {},
			item2Props = {},
			item1,
			item2,
			panelContent1,
			panelContent2,
		} = $props();
	</script>
	<Accordion.Root {...rootProps}>
		<Accordion.Item value={item1} {...item1Props}>
			<Accordion.Header>
				<Accordion.Trigger>Trigger 1</Accordion.Trigger>
			</Accordion.Header>
			<Accordion.Panel>{panelContent1}</Accordion.Panel>
		</Accordion.Item>
		<Accordion.Item value={item2} {...item2Props}>
			<Accordion.Header>
				<Accordion.Trigger>Trigger 2</Accordion.Trigger>
			</Accordion.Header>
			<Accordion.Panel>{panelContent2}</Accordion.Panel>
		</Accordion.Item>
	</Accordion.Root>
`;

const panels = { panelContent1: PANEL_CONTENT_1, panelContent2: PANEL_CONTENT_2 };

describe('<Accordion.Root />', () => {
	const { render } = createRenderer();

	// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`.
	function renderToString(_component: unknown, _options?: unknown): { hydrate: () => void } {
		throw new Error('renderToString is not implemented in tests/utils yet.');
	}

	describeConformance(Accordion.Root, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
	}));

	it('warns when hiddenUntilFound overrides keepMounted={false}', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(svelte`
				<Accordion.Root hiddenUntilFound keepMounted={false}>
					<Accordion.Item>
						<Accordion.Panel>Panel</Accordion.Panel>
					</Accordion.Item>
				</Accordion.Root>
			`);

			expect(warnSpy).toHaveBeenCalledWith(
				'Base UI: The `keepMounted={false}` prop on `Accordion.Root` is ignored when `hiddenUntilFound` is enabled, since panels must remain mounted while closed.',
			);
			expect(screen.getByText('Panel').getAttribute('hidden')).toBe('until-found');
		} finally {
			warnSpy.mockRestore();
		}
	});

	describe('ARIA attributes', () => {
		it('renders correct ARIA attributes', async () => {
			await render(SingleItem, {
				props: {
					rootProps: { defaultValue: [0] },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');
			const panel = screen.queryByText(PANEL_CONTENT_1) as HTMLElement;

			expect(trigger).toHaveAttribute('aria-controls');
			expect(panel.getAttribute('id')).toBe(trigger.getAttribute('aria-controls'));
			expect(panel).toHaveAttribute('role', 'region');
			expect(trigger.getAttribute('id')).toBe(panel.getAttribute('aria-labelledby'));
		});

		it('references manual panel id in trigger aria-controls', async () => {
			await render(SingleItem, {
				props: {
					rootProps: { defaultValue: [0] },
					itemProps: { value: 0 },
					panelProps: { id: 'custom-panel-id' },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');
			const panel = screen.queryByText(PANEL_CONTENT_1) as HTMLElement;

			expect(trigger).toHaveAttribute('aria-controls', 'custom-panel-id');
			expect(panel).toHaveAttribute('id', 'custom-panel-id');
		});

		it('references manual trigger id in panel aria-labelledby', async () => {
			await render(SingleItem, {
				props: {
					rootProps: { defaultValue: [0] },
					itemProps: { value: 0 },
					triggerProps: { id: 'custom-trigger-id' },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const panel = screen.getByText(PANEL_CONTENT_1);

			expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id');
		});

		it('updates panel labeling when a manual trigger id is added or changed', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { panelContent } = $props();
						let triggerId = $state<string | undefined>();
					</script>
					<button type="button" onclick={() => (triggerId = 'custom-trigger-id-1')}>Set id 1</button>
					<button type="button" onclick={() => (triggerId = 'custom-trigger-id-2')}>Set id 2</button>
					<Accordion.Root defaultValue={[0]}>
						<Accordion.Item value={0}>
							<Accordion.Header>
								<Accordion.Trigger id={triggerId}>Trigger 1</Accordion.Trigger>
							</Accordion.Header>
							<Accordion.Panel>{panelContent}</Accordion.Panel>
						</Accordion.Item>
					</Accordion.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT_1 } },
			);

			const trigger = screen.getByRole('button', { name: 'Trigger 1' });
			const panel = screen.getByText(PANEL_CONTENT_1);

			expect(trigger).toHaveAttribute('id');
			expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

			await user.click(screen.getByRole('button', { name: 'Set id 1' }));

			await waitFor(() => {
				expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id-1');
			});
			expect(trigger).toHaveAttribute('id', 'custom-trigger-id-1');

			await user.click(screen.getByRole('button', { name: 'Set id 2' }));

			await waitFor(() => {
				expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id-2');
			});
			expect(trigger).toHaveAttribute('id', 'custom-trigger-id-2');
		});

		it('restores panel labeling when a manual trigger id is removed', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { panelContent } = $props();
						let triggerId = $state<string | undefined>('custom-trigger-id');
					</script>
					<button type="button" onclick={() => (triggerId = undefined)}>Remove id</button>
					<Accordion.Root defaultValue={[0]}>
						<Accordion.Item value={0}>
							<Accordion.Header>
								<Accordion.Trigger id={triggerId}>Trigger 1</Accordion.Trigger>
							</Accordion.Header>
							<Accordion.Panel>{panelContent}</Accordion.Panel>
						</Accordion.Item>
					</Accordion.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT_1 } },
			);

			const trigger = screen.getByRole('button', { name: 'Trigger 1' });
			const panel = screen.getByText(PANEL_CONTENT_1);

			expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id');

			await user.click(screen.getByRole('button', { name: 'Remove id' }));

			await waitFor(() => {
				expect(panel.getAttribute('aria-labelledby')).toMatch(/^base-ui-/);
			});
			expect(trigger).toHaveAttribute('id', panel.getAttribute('aria-labelledby'));
		});

		// Svelte: no StrictMode; the double mount it adds has no counterpart.
		it('unregisters generated part ids when the trigger or panel unmounts', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { parts, panelContent } = $props();</script>
					<Accordion.Root defaultValue={[0]}>
						<Accordion.Item value={0}>
							<Accordion.Header>
								{#if parts !== 'panel'}<Accordion.Trigger>Trigger 1</Accordion.Trigger>{/if}
							</Accordion.Header>
							{#if parts !== 'trigger'}<Accordion.Panel>{panelContent}</Accordion.Panel>{/if}
						</Accordion.Item>
					</Accordion.Root>
				`,
				{ props: { parts: 'both', panelContent: PANEL_CONTENT_1 } },
			);

			await setProps({ parts: 'panel' });
			expect(screen.getByText(PANEL_CONTENT_1)).not.toHaveAttribute('aria-labelledby');

			await setProps({ parts: 'both' });
			let trigger = screen.getByRole('button', { name: 'Trigger 1' });
			let panel = screen.getByText(PANEL_CONTENT_1);
			expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

			await setProps({ parts: 'trigger' });
			expect(screen.getByRole('button', { name: 'Trigger 1' })).not.toHaveAttribute(
				'aria-controls',
			);

			await setProps({ parts: 'both' });
			trigger = screen.getByRole('button', { name: 'Trigger 1' });
			panel = screen.getByText(PANEL_CONTENT_1);
			expect(trigger).toHaveAttribute('aria-controls', panel.id);
		});

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('preserves generated part associations during hydration', async () => {
			const { hydrate } = renderToString(SingleItem, {
				props: {
					rootProps: { defaultValue: [0] },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			let trigger = screen.getByRole('button', { name: 'Trigger 1' });
			let panel = screen.getByText(PANEL_CONTENT_1);
			expect(trigger).toHaveAttribute('aria-controls', panel.id);
			expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

			hydrate();

			await waitFor(() => {
				trigger = screen.getByRole('button', { name: 'Trigger 1' });
				panel = screen.getByText(PANEL_CONTENT_1);
				expect(trigger).toHaveAttribute('aria-controls', panel.id);
			});
			await waitFor(() => {
				expect(panel).toHaveAttribute('aria-labelledby', trigger.id);
			});
		});
	});

	describe('uncontrolled', () => {
		it.skipIf(isJSDOM)('open state', async () => {
			const { user } = await render(SingleItem, { props: { panelContent: PANEL_CONTENT_1 } });

			const trigger = screen.getByRole('button');

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);

			await user.pointer({ keys: '[MouseLeft]', target: trigger });

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

			await user.pointer({ keys: '[MouseLeft]', target: trigger });

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		});

		describe('prop: defaultValue', () => {
			it('custom item value', async () => {
				await render(TwoItems, {
					props: {
						rootProps: { defaultValue: ['first'] },
						item1: 'first',
						item2: 'second',
						...panels,
					},
				});

				expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
				expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
				expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

				expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
			});
		});
	});

	describe('controlled', () => {
		it.skipIf(isJSDOM)('open state', async () => {
			const { setProps } = await render(SingleItem, {
				props: {
					rootProps: { value: [] as number[] },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);

			await setProps({ rootProps: { value: [0] } });

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

			await setProps({ rootProps: { value: [] } });

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		});

		describe('prop: value', () => {
			it('custom item value', async () => {
				await render(TwoItems, {
					props: {
						rootProps: { value: ['one'] },
						item1: 'one',
						item2: 'second',
						...panels,
					},
				});

				expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
				expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
				expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

				expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
			});
		});
	});

	describe('prop: disabled', () => {
		const DisabledItems = svelte`
			<script lang="ts">
				let { rootProps = {}, item1Props = {}, panelContent1, panelContent2 } = $props();
			</script>
			<Accordion.Root defaultValue={[0]} {...rootProps}>
				<Accordion.Item data-testid="item1" value={0} {...item1Props}>
					<Accordion.Header>
						<Accordion.Trigger>Trigger 1</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Panel>{panelContent1}</Accordion.Panel>
				</Accordion.Item>
				<Accordion.Item data-testid="item2" value={1}>
					<Accordion.Header>
						<Accordion.Trigger>Trigger 2</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Panel>{panelContent2}</Accordion.Panel>
				</Accordion.Item>
			</Accordion.Root>
		`;

		it('can disable the whole accordion', async () => {
			await render(DisabledItems, { props: { rootProps: { disabled: true }, ...panels } });

			const item1 = screen.getByTestId('item1');
			const panel1 = screen.queryByText(PANEL_CONTENT_1);
			const [header1, header2] = screen.getAllByRole('heading');
			const [trigger1, trigger2] = screen.getAllByRole('button');
			const item2 = screen.getByTestId('item2');

			[item1, header1, trigger1, panel1, item2, header2, trigger2].forEach((element) => {
				expect(element).toHaveAttribute('data-disabled');
			});
		});

		it('can disable one accordion item', async () => {
			await render(DisabledItems, { props: { item1Props: { disabled: true }, ...panels } });

			const item1 = screen.getByTestId('item1');
			const panel1 = screen.queryByText(PANEL_CONTENT_1);
			const [header1, header2] = screen.getAllByRole('heading');
			const [trigger1, trigger2] = screen.getAllByRole('button');
			const item2 = screen.getByTestId('item2');

			[item1, header1, trigger1, panel1].forEach((element) => {
				expect(element).toHaveAttribute('data-disabled');
			});
			[item2, header2, trigger2].forEach((element) => {
				expect(element).not.toHaveAttribute('data-disabled');
			});
		});

		it.each(['root', 'item'] as const)(
			'does not toggle or fire callbacks when the %s is disabled',
			async (disabledPart) => {
				const onValueChange = vi.fn();
				const onOpenChange = vi.fn();

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { disabledPart, onValueChange, onOpenChange, panelContent1, panelContent2 } =
								$props();
						</script>
						<Accordion.Root disabled={disabledPart === 'root'} {onValueChange}>
							<Accordion.Item value={0} disabled={disabledPart === 'item'} {onOpenChange}>
								<Accordion.Header>
									<Accordion.Trigger disabled={false}>Trigger 1</Accordion.Trigger>
								</Accordion.Header>
								<Accordion.Panel>{panelContent1}</Accordion.Panel>
							</Accordion.Item>
							<Accordion.Item value={1} {onOpenChange}>
								<Accordion.Header>
									<Accordion.Trigger disabled={false}>Trigger 2</Accordion.Trigger>
								</Accordion.Header>
								<Accordion.Panel>{panelContent2}</Accordion.Panel>
							</Accordion.Item>
						</Accordion.Root>
					`,
					{ props: { disabledPart, onValueChange, onOpenChange, ...panels } },
				);

				const [trigger1] = screen.getAllByRole('button');

				await user.pointer({ keys: '[MouseLeft]', target: trigger1 });
				trigger1.focus();
				await user.keyboard('[Space]');
				await user.keyboard('[Enter]');

				expect(trigger1).toHaveAttribute('aria-expanded', 'false');
				expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
				expect(onValueChange.mock.calls.length).toBe(0);
				expect(onOpenChange.mock.calls.length).toBe(0);
			},
		);
	});

	it('allows onMouseUp to call preventBaseUIHandler on the trigger', async () => {
		await render(
			svelte`
				<script lang="ts">let { panelContent } = $props();</script>
				<Accordion.Root>
					<Accordion.Item value={0}>
						<Accordion.Header>
							<Accordion.Trigger onmouseup={(event: any) => event.preventBaseUIHandler()}>
								Trigger 1
							</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Panel>{panelContent}</Accordion.Panel>
					</Accordion.Item>
				</Accordion.Root>
			`,
			{ props: { panelContent: PANEL_CONTENT_1 } },
		);

		const trigger = screen.getByRole('button', { name: 'Trigger 1' });

		expect(() => fireEvent.mouseUp(trigger)).not.toThrow();
	});

	describe.skipIf(isJSDOM)('keyboard interactions', () => {
		it.each([
			{ triggerKind: 'interactive', isNativeButton: true, key: 'Enter' },
			{ triggerKind: 'interactive', isNativeButton: true, key: 'Space' },
			{ triggerKind: 'non-interactive', isNativeButton: false, key: 'Enter' },
			{ triggerKind: 'non-interactive', isNativeButton: false, key: 'Space' },
		])(
			'key: $key toggles the Accordion open state with $triggerKind triggers',
			async ({ isNativeButton, key }) => {
				const { user } = await render(SingleItem, {
					props: {
						triggerProps: {
							nativeButton: isNativeButton,
							render: isNativeButton ? undefined : 'span',
						},
						panelContent: PANEL_CONTENT_1,
					},
				});

				const trigger = screen.getByRole('button');

				expect(trigger).toHaveAttribute('aria-expanded', 'false');

				expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				await user.keyboard(`[${key}]`);

				expect(trigger).toHaveAttribute('aria-expanded', 'true');
				expect(trigger).toHaveAttribute('data-panel-open');
				expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
				expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

				await user.keyboard(`[${key}]`);

				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			},
		);
	});

	describe('keyboard activation timing', () => {
		it.each([
			{ triggerKind: 'interactive', isNativeButton: true },
			{ triggerKind: 'non-interactive', isNativeButton: false },
		])(
			'opens and closes on Space keyup when rendering $triggerKind triggers',
			async ({ isNativeButton }) => {
				const onOpenChange = vi.fn();

				const { user } = await render(SingleItem, {
					props: {
						itemProps: { onOpenChange },
						triggerProps: {
							nativeButton: isNativeButton,
							render: isNativeButton ? undefined : 'span',
						},
						panelContent: PANEL_CONTENT_1,
					},
				});

				const trigger = screen.getByRole('button');

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();

				await user.keyboard('[Space>]');
				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(screen.queryByText(PANEL_CONTENT_1)).not.toBeInTheDocument();
				expect(onOpenChange).not.toHaveBeenCalled();

				await user.keyboard('[/Space]');
				expect(trigger).toHaveAttribute('aria-expanded', 'true');
				expect(screen.getByText(PANEL_CONTENT_1)).toBeInTheDocument();
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());

				await user.keyboard('[Space>]');
				expect(trigger).toHaveAttribute('aria-expanded', 'true');
				expect(screen.getByText(PANEL_CONTENT_1)).toBeInTheDocument();
				expect(onOpenChange).toHaveBeenCalledTimes(1);

				await user.keyboard('[/Space]');
				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(screen.queryByText(PANEL_CONTENT_1)).not.toBeInTheDocument();
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
			},
		);
	});

	describe('BaseUIChangeEventDetails', () => {
		const cancelOnOpen = (nextOpen: boolean, eventDetails: { cancel: () => void }) => {
			if (nextOpen) {
				eventDetails.cancel();
			}
		};

		it('onOpenChange cancel() prevents opening while uncontrolled', async () => {
			const onValueChange = vi.fn();

			await render(SingleItem, {
				props: {
					rootProps: { onValueChange },
					itemProps: { value: 0, onOpenChange: cancelOnOpen },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(0);
		});

		it('onValueChange cancel() prevents opening while uncontrolled', async () => {
			const onValueChange = vi.fn((_value, eventDetails: AccordionRootChangeEventDetails) => {
				eventDetails.cancel();
			});

			await render(SingleItem, {
				props: {
					rootProps: { onValueChange },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it('onValueChange cancel() prevents closing while uncontrolled', async () => {
			const onValueChange = vi.fn((_value, eventDetails: AccordionRootChangeEventDetails) => {
				eventDetails.cancel();
			});

			await render(SingleItem, {
				props: {
					rootProps: { defaultValue: [0], onValueChange },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(onValueChange).toHaveBeenCalledOnce();
			expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
		});

		it('onOpenChange cancel() prevents onValueChange while controlled', async () => {
			const onValueChange = vi.fn();

			await render(SingleItem, {
				props: {
					rootProps: { value: [], onValueChange },
					itemProps: { value: 0, onOpenChange: cancelOnOpen },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(0);
		});

		it('onValueChange cancel() prevents opening while controlled', async () => {
			const onValueChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { onValueChange, panelContent } = $props();
						let value = $state<number[]>([]);
					</script>
					<Accordion.Root
						{value}
						onValueChange={(nextValue, eventDetails) => {
							onValueChange(nextValue, eventDetails);
							eventDetails.cancel();
							if (!eventDetails.isCanceled) {
								value = nextValue;
							}
						}}
					>
						<Accordion.Item value={0}>
							<Accordion.Header>
								<Accordion.Trigger>Trigger 1</Accordion.Trigger>
							</Accordion.Header>
							<Accordion.Panel>{panelContent}</Accordion.Panel>
						</Accordion.Item>
					</Accordion.Root>
				`,
				{ props: { onValueChange, panelContent: PANEL_CONTENT_1 } },
			);

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it('onValueChange cancel() prevents opening while multiple', async () => {
			const onValueChange = vi.fn((_value, eventDetails: AccordionRootChangeEventDetails) => {
				eventDetails.cancel();
			});

			await render(SingleItem, {
				props: {
					rootProps: { multiple: true, onValueChange },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it('onValueChange cancel() prevents closing while multiple', async () => {
			const onValueChange = vi.fn((_value, eventDetails: AccordionRootChangeEventDetails) => {
				eventDetails.cancel();
			});

			await render(SingleItem, {
				props: {
					rootProps: { defaultValue: [0], multiple: true, onValueChange },
					itemProps: { value: 0 },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it('keeps an array item value intact while multiple', async () => {
			const itemValue = ['section', 'details'];
			const onValueChange = vi.fn();

			await render(SingleItem, {
				props: {
					rootProps: { multiple: true, onValueChange },
					itemProps: { value: itemValue },
					panelContent: PANEL_CONTENT_1,
				},
			});

			const trigger = screen.getByRole('button');

			fireEvent.click(trigger);

			expect(onValueChange.mock.calls[0][0]).toEqual([itemValue]);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
		});
	});

	describe.skipIf(isJSDOM)('prop: multiple', () => {
		it('multiple items can be open when `multiple = true`', async () => {
			const { user } = await render(TwoItems, {
				props: { rootProps: { multiple: true }, ...panels },
			});

			const [trigger1, trigger2] = screen.getAllByRole('button');

			expect(trigger1).not.toHaveAttribute('data-panel-open');
			expect(trigger2).not.toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);

			await user.pointer({ keys: '[MouseLeft]', target: trigger1 });
			await user.pointer({ keys: '[MouseLeft]', target: trigger2 });

			expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(screen.queryByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
			expect(trigger1).toHaveAttribute('data-panel-open');
			expect(trigger2).toHaveAttribute('data-panel-open');

			await user.pointer({ keys: '[MouseLeft]', target: trigger1 });

			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
			expect(trigger1).not.toHaveAttribute('data-panel-open');
			expect(trigger2).toHaveAttribute('data-panel-open');
		});

		it('when false only one item can be open', async () => {
			const { user } = await render(TwoItems, {
				props: { rootProps: { multiple: false }, ...panels },
			});

			const [trigger1, trigger2] = screen.getAllByRole('button');

			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
			expect(trigger1).not.toHaveAttribute('data-panel-open');
			expect(trigger2).not.toHaveAttribute('data-panel-open');

			await user.pointer({ keys: '[MouseLeft]', target: trigger1 });

			expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(trigger1).toHaveAttribute('data-panel-open');

			await user.pointer({ keys: '[MouseLeft]', target: trigger2 });

			expect(screen.queryByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
			expect(trigger2).toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(trigger1).not.toHaveAttribute('data-panel-open');
		});
	});

	describe.skipIf(isJSDOM)('prop: onValueChange', () => {
		it('default item value', async () => {
			const onValueChange = vi.fn();

			const { user } = await render(TwoItems, {
				props: {
					rootProps: { onValueChange, multiple: true },
					item1: 0,
					item2: 1,
					panelContent1: '1',
					panelContent2: '2',
				},
			});

			const [trigger1, trigger2] = screen.getAllByRole('button');

			expect(onValueChange.mock.calls.length).toBe(0);

			await user.pointer({ keys: '[MouseLeft]', target: trigger1 });

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toEqual([0]);
			expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
			expect(onValueChange.mock.lastCall?.[1].event.type).not.toBe('base-ui');

			trigger2.focus();
			await user.keyboard('[Space]');

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.lastCall?.[0]).toEqual([0, 1]);
			expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
			expect(onValueChange.mock.lastCall?.[1].event.type).not.toBe('base-ui');
		});

		it('custom item value', async () => {
			const onValueChange = vi.fn();

			const { user } = await render(TwoItems, {
				props: {
					rootProps: { onValueChange, multiple: true },
					item1: 'one',
					item2: 'two',
					panelContent1: '1',
					panelContent2: '2',
				},
			});

			const [trigger1, trigger2] = screen.getAllByRole('button');

			expect(onValueChange.mock.calls.length).toBe(0);

			await user.pointer({ keys: '[MouseLeft]', target: trigger2 });

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toEqual(['two']);

			await user.pointer({ keys: '[MouseLeft]', target: trigger1 });

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1][0]).toEqual(['two', 'one']);
		});

		it('`multiple` is false', async () => {
			const onValueChange = vi.fn();

			const { user } = await render(TwoItems, {
				props: {
					rootProps: { onValueChange, multiple: false },
					item1: 'one',
					item2: 'two',
					panelContent1: '1',
					panelContent2: '2',
				},
			});

			const [trigger1, trigger2] = screen.getAllByRole('button');

			expect(onValueChange.mock.calls.length).toBe(0);

			await user.pointer({ keys: '[MouseLeft]', target: trigger1 });

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toEqual(['one']);

			await user.pointer({ keys: '[MouseLeft]', target: trigger2 });

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1][0]).toEqual(['two']);
		});
	});
});
