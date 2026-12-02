// Ported from mui/base-ui packages/react/src/toggle-group/ToggleGroup.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { ToggleGroup } from '../../../src/index.js';
import type { TextDirection } from '../../../src/index.js';
import type { Orientation } from '../../../src/base/react/internals/types.js';
import {
	act,
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
} from '../../utils/index.js';

const TwoToggles = svelte`
	<script lang="ts">let groupProps = $props();</script>
	<ToggleGroup {...groupProps}>
		<Toggle value="one" />
		<Toggle value="two" />
	</ToggleGroup>
`;

const ThreeToggles = svelte`
	<script lang="ts">let groupProps = $props();</script>
	<ToggleGroup {...groupProps}>
		<Toggle value="one" />
		<Toggle value="two" />
		<Toggle value="three" />
	</ToggleGroup>
`;

describe('<ToggleGroup />', () => {
	const { render } = createRenderer();

	describeConformance(ToggleGroup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
	}));

	it('renders a `group`', async () => {
		await render(svelte`<ToggleGroup aria-label="My Toggle Group" />`);

		expect(screen.queryByRole('group', { name: 'My Toggle Group' })).not.toBe(null);
	});

	describe('uncontrolled', () => {
		it('pressed state', async ({ skip }) => {
			// oxlint-disable-next-line vitest/no-conditional-in-test
			if (isJSDOM) {
				skip();
			}

			const { user } = await render(TwoToggles);

			const [button1, button2] = screen.getAllByRole('button');

			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.pointer({ keys: '[MouseLeft]', target: button1! });

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button1).toHaveAttribute('data-pressed');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.pointer({ keys: '[MouseLeft]', target: button2! });

			expect(button2).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('data-pressed');
			expect(button1).toHaveAttribute('aria-pressed', 'false');
		});

		it('prop: defaultValue', async () => {
			const { user } = await render(TwoToggles, { props: { defaultValue: ['two'] } });

			const [button1, button2] = screen.getAllByRole('button');

			expect(button2).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('data-pressed');
			expect(button1).toHaveAttribute('aria-pressed', 'false');

			await user.pointer({ keys: '[MouseLeft]', target: button1! });

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button1).toHaveAttribute('data-pressed');
			expect(button2).toHaveAttribute('aria-pressed', 'false');
		});

		it('when Toggles omit value', async () => {
			const { user } = await render(svelte`
				<ToggleGroup>
					<Toggle />
					<Toggle value="" />
				</ToggleGroup>
			`);

			const [button1, button2] = screen.getAllByRole('button');

			expect(button2).toHaveAttribute('aria-pressed', 'false');
			expect(button1).toHaveAttribute('aria-pressed', 'false');

			await user.click(button1!);
			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.click(button2!);
			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'true');
		});

		it('should warn if Toggle value is not set and ToggleGroup value is defined', async () => {
			vi.spyOn(console, 'error')
				.mockName('console.error')
				.mockImplementation(() => {});

			await render(svelte`
				<ToggleGroup defaultValue={['one']}>
					<Toggle />
					<Toggle />
				</ToggleGroup>
			`);

			expect(console.error).toHaveBeenCalledExactlyOnceWith(
				'Base UI: A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop. This will cause issues between the Toggle Group and Toggle values. Provide the `<Toggle>` with a `value` prop matching the `<ToggleGroup>` values prop type.',
			);
		});
	});

	describe('controlled', () => {
		it('pressed state', async () => {
			const { setProps } = await render(TwoToggles, { props: { value: ['two'] } });

			const [button1, button2] = screen.getAllByRole('button');

			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('data-pressed');

			await setProps({ value: ['one'] });

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button1).toHaveAttribute('data-pressed');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await setProps({ value: ['two'] });

			expect(button2).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('data-pressed');
			expect(button1).toHaveAttribute('aria-pressed', 'false');
		});

		it('prop: value', async () => {
			const { setProps } = await render(TwoToggles, { props: { value: ['two'] } });

			const [button1, button2] = screen.getAllByRole('button');

			expect(button2).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('data-pressed');
			expect(button1).toHaveAttribute('aria-pressed', 'false');

			await setProps({ value: ['one'] });

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button1).toHaveAttribute('data-pressed');
			expect(button2).toHaveAttribute('aria-pressed', 'false');
		});
	});

	describe('prop: disabled', () => {
		it('can disable the whole group', async () => {
			await render(TwoToggles, { props: { disabled: true } });

			const [button1, button2] = screen.getAllByRole('button');

			expect(button1).toHaveAttribute('aria-disabled', 'true');
			expect(button1).toHaveAttribute('data-disabled');
			expect(button2).toHaveAttribute('aria-disabled', 'true');
			expect(button2).toHaveAttribute('data-disabled');
		});

		it('can disable individual items', async () => {
			await render(svelte`
				<ToggleGroup>
					<Toggle value="one" />
					<Toggle value="two" disabled />
				</ToggleGroup>
			`);

			const [button1, button2] = screen.getAllByRole('button');

			expect(button1).toHaveAttribute('aria-disabled', 'false');
			expect(button1).not.toHaveAttribute('data-disabled');
			expect(button2).toHaveAttribute('aria-disabled', 'true');
			expect(button2).toHaveAttribute('data-disabled');
		});
	});

	describe('prop: orientation', () => {
		it('vertical', async () => {
			await render(TwoToggles, { props: { orientation: 'vertical' } });

			const group = screen.queryByRole('group');
			expect(group).toHaveAttribute('data-orientation', 'vertical');
		});

		it('does not render aria-orientation on role="group"', async () => {
			await render(TwoToggles, { props: { orientation: 'horizontal' } });

			const group = screen.queryByRole('group');
			expect(group).not.toHaveAttribute('aria-orientation');
		});
	});

	describe('prop: multiple', () => {
		it('sets data-multiple only when true', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { multiple } = $props();</script>
					<ToggleGroup {multiple}>
						<Toggle value="one" />
					</ToggleGroup>
				`,
				{ props: { multiple: undefined } },
			);

			const group = screen.getByRole('group');
			expect(group).not.toHaveAttribute('data-multiple');

			await setProps({ multiple: true });
			expect(group).toHaveAttribute('data-multiple');

			await setProps({ multiple: false });
			expect(group).not.toHaveAttribute('data-multiple');
		});

		it('multiple items can be pressed when true', async () => {
			const { user } = await render(TwoToggles, {
				props: { multiple: true, defaultValue: ['one'] },
			});

			const [button1, button2] = screen.getAllByRole('button');

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.pointer({ keys: '[MouseLeft]', target: button2! });

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'true');
		});

		it('only one item can be pressed when false', async () => {
			const { user } = await render(TwoToggles, { props: { defaultValue: ['one'] } });

			const [button1, button2] = screen.getAllByRole('button');

			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.pointer({ keys: '[MouseLeft]', target: button2! });

			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'true');
		});

		it('when Toggles omit value', async () => {
			const { user } = await render(svelte`
				<ToggleGroup multiple>
					<Toggle value="" />
					<Toggle />
				</ToggleGroup>
			`);

			const [button1, button2] = screen.getAllByRole('button');

			expect(button2).toHaveAttribute('aria-pressed', 'false');
			expect(button1).toHaveAttribute('aria-pressed', 'false');

			await user.click(button1!);
			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.click(button2!);
			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'true');

			await user.click(button1!);
			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'true');
		});
	});

	describe.skipIf(isJSDOM)('prop: multiple transitions', () => {
		const TestToggleGroup = svelte`
			<script lang="ts">let { multiple, inToolbar } = $props();</script>
			{#snippet group()}
				<ToggleGroup data-testid="toggle-group" defaultValue={['one']} {multiple}>
					<Toggle value="one">One</Toggle>
					<Toggle value="two">Two</Toggle>
				</ToggleGroup>
			{/snippet}
			{#if inToolbar}
				<Toolbar.Root>
					<Toolbar.Group>{@render group()}</Toolbar.Group>
				</Toolbar.Root>
			{:else}
				{@render group()}
			{/if}
		`;

		async function runCase(inToolbar: boolean) {
			const { user, setProps } = await render(TestToggleGroup, {
				props: { multiple: false, inToolbar },
			});
			const group = screen.getByTestId('toggle-group');
			const [button1, button2] = screen.getAllByRole('button');

			expect(group).not.toHaveAttribute('data-multiple');
			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await user.keyboard('[Tab][ArrowRight]');
			expect(button2).toHaveFocus();

			await user.click(button2!);
			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'true');

			await setProps({ multiple: true });
			expect(group).toHaveAttribute('data-multiple');

			await user.click(button1!);
			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'true');

			await user.click(button2!);
			expect(button1).toHaveAttribute('aria-pressed', 'true');
			expect(button2).toHaveAttribute('aria-pressed', 'false');

			await setProps({ multiple: false });
			expect(group).not.toHaveAttribute('data-multiple');

			await user.click(button2!);
			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(button2).toHaveAttribute('aria-pressed', 'true');

			await user.keyboard('[ArrowLeft]');
			expect(button1).toHaveFocus();
		}

		// oxlint-disable-next-line vitest/expect-expect -- the assertions are in runCase
		it.each([['standalone', false]] as const)(
			'preserves selection and roving focus when %s',
			async (_label, inToolbar) => {
				await runCase(inToolbar);
			},
		);

		// PENDING(toolbar): needs Toolbar.Root and Toolbar.Group at 1.9 to set the toolbar contexts.
		// oxlint-disable-next-line vitest/no-disabled-tests, vitest/expect-expect
		it.skip.each([['nested in Toolbar.Group', true]] as const)(
			'preserves selection and roving focus when %s',
			async (_label, inToolbar) => {
				await runCase(inToolbar);
			},
		);
	});

	describe.skipIf(isJSDOM)('keyboard interactions', () => {
		const arrowKeyCases: Array<{
			direction: TextDirection;
			orientation: Orientation;
			nextKey: string;
			prevKey: string;
			ignoredNextKey: string;
			ignoredPrevKey: string;
		}> = [
			{
				direction: 'ltr',
				orientation: 'horizontal',
				nextKey: 'ArrowRight',
				prevKey: 'ArrowLeft',
				ignoredNextKey: 'ArrowDown',
				ignoredPrevKey: 'ArrowUp',
			},
			{
				direction: 'ltr',
				orientation: 'vertical',
				nextKey: 'ArrowDown',
				prevKey: 'ArrowUp',
				ignoredNextKey: 'ArrowRight',
				ignoredPrevKey: 'ArrowLeft',
			},
			{
				direction: 'rtl',
				orientation: 'horizontal',
				nextKey: 'ArrowLeft',
				prevKey: 'ArrowRight',
				ignoredNextKey: 'ArrowDown',
				ignoredPrevKey: 'ArrowUp',
			},
			{
				direction: 'rtl',
				orientation: 'vertical',
				nextKey: 'ArrowDown',
				prevKey: 'ArrowUp',
				ignoredNextKey: 'ArrowLeft',
				ignoredPrevKey: 'ArrowRight',
			},
		];

		it.each(arrowKeyCases)(
			'$direction, orientation: $orientation moves focus with arrow keys',
			async ({ direction, orientation, nextKey, prevKey, ignoredNextKey, ignoredPrevKey }) => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { direction, orientation } = $props();</script>
						<DirectionProvider {direction}>
							<ToggleGroup {orientation}>
								<Toggle value="one" />
								<Toggle value="two" />
								<Toggle value="three" />
							</ToggleGroup>
						</DirectionProvider>
					`,
					{ props: { direction, orientation } },
				);

				const [button1, button2, button3] = screen.getAllByRole('button');

				await user.keyboard('[Tab]');

				expect(button1).toHaveAttribute('tabindex', '0');
				expect(button1).toHaveFocus();

				await user.keyboard(`[${nextKey}]`);

				expect(button2).toHaveAttribute('tabindex', '0');
				expect(button2).toHaveFocus();

				await user.keyboard(`[${nextKey}]`);

				expect(button3).toHaveAttribute('tabindex', '0');
				expect(button3).toHaveFocus();

				// loop to the beginning
				await user.keyboard(`[${nextKey}]`);

				expect(button1).toHaveAttribute('tabindex', '0');
				expect(button1).toHaveFocus();

				await user.keyboard(`[${prevKey}]`);

				expect(button3).toHaveAttribute('tabindex', '0');
				expect(button3).toHaveFocus();

				await user.keyboard(`[${prevKey}]`);

				expect(button2).toHaveAttribute('tabindex', '0');
				expect(button2).toHaveFocus();

				// keys from the other axis should not move focus
				await user.keyboard(`[${ignoredNextKey}]`);

				expect(button2).toHaveAttribute('tabindex', '0');
				expect(button2).toHaveFocus();

				await user.keyboard(`[${ignoredPrevKey}]`);

				expect(button2).toHaveAttribute('tabindex', '0');
				expect(button2).toHaveFocus();
			},
		);

		it('Home key moves focus to the first item', async () => {
			const { user } = await render(ThreeToggles);

			const [button1, button2, button3] = screen.getAllByRole('button');

			await user.keyboard('[Tab]');
			expect(button1).toHaveFocus();

			await user.keyboard('[ArrowRight][ArrowRight]');
			expect(button3).toHaveFocus();

			await user.keyboard('[Home]');
			expect(button1).toHaveAttribute('tabindex', '0');
			expect(button1).toHaveFocus();

			await user.keyboard('[ArrowRight]');
			expect(button2).toHaveFocus();

			await user.keyboard('[Home]');
			expect(button1).toHaveAttribute('tabindex', '0');
			expect(button1).toHaveFocus();
		});

		it('End key moves focus to the last item', async () => {
			const { user } = await render(ThreeToggles);

			const [button1, button2, button3] = screen.getAllByRole('button');

			await user.keyboard('[Tab]');
			expect(button1).toHaveFocus();

			await user.keyboard('[End]');
			expect(button3).toHaveAttribute('tabindex', '0');
			expect(button3).toHaveFocus();

			await user.keyboard('[ArrowLeft]');
			expect(button2).toHaveFocus();

			await user.keyboard('[End]');
			expect(button3).toHaveAttribute('tabindex', '0');
			expect(button3).toHaveFocus();
		});

		it.each([{ key: 'Enter' }, { key: 'Space' }])(
			'key: $key toggles the pressed state',
			async ({ key }) => {
				const { user } = await render(TwoToggles);

				const [button1] = screen.getAllByRole('button');

				expect(button1).toHaveAttribute('aria-pressed', 'false');

				await act(async () => {
					button1!.focus();
				});

				await user.keyboard(`[${key}]`);

				expect(button1).toHaveAttribute('aria-pressed', 'true');

				await user.keyboard(`[${key}]`);

				expect(button1).toHaveAttribute('aria-pressed', 'false');
			},
		);
	});

	describe('prop: onValueChange', () => {
		it('fires when an Item is clicked', async () => {
			const onValueChange = vi.fn();

			const { user } = await render(TwoToggles, { props: { onValueChange } });

			const [button1, button2] = screen.getAllByRole('button');

			expect(onValueChange.mock.calls.length).toBe(0);

			await user.pointer({ keys: '[MouseLeft]', target: button1! });

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]![0]).toEqual(['one']);

			await user.pointer({ keys: '[MouseLeft]', target: button2! });

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1]![0]).toEqual(['two']);
		});

		it('does not change the value when the event is canceled', async () => {
			const onValueChange = vi.fn((_value, eventDetails) => {
				eventDetails.cancel();
			});

			const { user } = await render(TwoToggles, { props: { onValueChange } });

			const [button1] = screen.getAllByRole('button');

			await user.pointer({ keys: '[MouseLeft]', target: button1! });

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(button1).toHaveAttribute('aria-pressed', 'false');
		});

		it.skipIf(isJSDOM).each([{ key: 'Enter' }, { key: 'Space' }])(
			'fires when the $key is pressed',
			async ({ key }) => {
				const onValueChange = vi.fn();

				const { user } = await render(TwoToggles, { props: { onValueChange } });

				const [button1, button2] = screen.getAllByRole('button');

				expect(onValueChange.mock.calls.length).toBe(0);

				await act(async () => {
					button1!.focus();
				});

				await user.keyboard(`[${key}]`);

				expect(onValueChange.mock.calls.length).toBe(1);
				expect(onValueChange.mock.calls[0]![0]).toEqual(['one']);

				await act(async () => {
					button2!.focus();
				});

				await user.keyboard(`[${key}]`);

				expect(onValueChange.mock.calls.length).toBe(2);
				expect(onValueChange.mock.calls[1]![0]).toEqual(['two']);
			},
		);
	});
});
