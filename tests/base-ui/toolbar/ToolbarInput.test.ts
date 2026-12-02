// Ported from mui/base-ui packages/react/src/toolbar/input/ToolbarInput.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toolbar } from '../../../src/index.js';
import type { Orientation } from '../../../src/base/react/internals/types.js';
import {
	ARROW_UP,
	ARROW_DOWN,
	ARROW_LEFT,
	ARROW_RIGHT,
} from '../../../src/base/react/internals/composite/composite.js';
import { createRenderer, describeConformance, isJSDOM, screen, svelte } from '../../utils/index.js';

describe('<Toolbar.Input />', () => {
	const { render } = createRenderer();

	describeConformance(Toolbar.Input, () => ({
		refInstanceof: window.HTMLInputElement,
		testRenderPropWith: 'input',
		render,
		wrapper: svelte`
			<script lang="ts">
				import TestToolbarContexts from './fixtures/TestToolbarContexts.svelte';
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<TestToolbarContexts>
				<Part {...partProps} bind:ref />
			</TestToolbarContexts>
		`,
	}));

	describe('pointer interactions', () => {
		it('does not steal focus while disabled and becomes pointer-focusable when enabled', async () => {
			const { setProps, user } = await render(
				svelte`
					<script lang="ts">let { disabled } = $props();</script>
					<Toolbar.Root>
						<Toolbar.Button data-testid="button" />
						<Toolbar.Input data-testid="input" {disabled} />
					</Toolbar.Root>
				`,
				{ props: { disabled: true } },
			);
			const button = screen.getByTestId('button');
			const input = screen.getByTestId('input');

			await user.keyboard('[Tab]');
			expect(button).toHaveFocus();

			await user.click(input);
			expect(button).toHaveFocus();

			await setProps({ disabled: false });
			await user.click(input);
			expect(input).toHaveFocus();
		});

		it('prevents click default actions while disabled', async () => {
			const { setProps, user } = await render(
				svelte`
					<script lang="ts">let { disabled } = $props();</script>
					<Toolbar.Root>
						<Toolbar.Input type="checkbox" {disabled} />
					</Toolbar.Root>
				`,
				{ props: { disabled: true } },
			);
			const input = screen.getByRole('checkbox');

			await user.click(input);
			expect(input).not.toBeChecked();

			await setProps({ disabled: false });
			await user.click(input);
			expect(input).toBeChecked();
		});
	});

	describe.skipIf(isJSDOM)('keyboard navigation', () => {
		it.each([
			['ltr', ARROW_RIGHT, ARROW_LEFT],
			['rtl', ARROW_LEFT, ARROW_RIGHT],
		] as const)(
			'respects caret and selection boundaries in horizontal %s toolbars',
			async (direction, nextKey, previousKey) => {
				const { user } = await render(
					svelte`
							<script lang="ts">let { direction } = $props();</script>
							<DirectionProvider {direction}>
								<Toolbar.Root orientation="horizontal">
									<Toolbar.Button data-testid="before" />
									<Toolbar.Input defaultValue="abcd" />
									<Toolbar.Button data-testid="after" />
								</Toolbar.Root>
							</DirectionProvider>
					`,
					{ props: { direction } },
				);
				const input = screen.getByRole('textbox') as HTMLInputElement;
				const before = screen.getByTestId('before');
				const after = screen.getByTestId('after');

				await user.keyboard('[Tab]');
				await user.keyboard(`[${nextKey}]`);
				expect(input).toHaveFocus();

				input.setSelectionRange(1, 3);
				await user.keyboard(`[${nextKey}]`);
				expect(input).toHaveFocus();

				input.setSelectionRange(2, 2);
				await user.keyboard(`[ShiftLeft>][${nextKey}][/ShiftLeft]`);
				expect(input).toHaveFocus();

				const nextBoundary =
					direction === 'rtl' || nextKey === ARROW_RIGHT ? input.value.length : 0;
				input.setSelectionRange(nextBoundary, nextBoundary);
				await user.keyboard(`[${nextKey}]`);
				expect(after).toHaveFocus();

				await user.keyboard(`[${previousKey}]`);
				expect(input).toHaveFocus();
				const previousBoundary =
					direction === 'rtl' || previousKey === ARROW_LEFT ? 0 : input.value.length;
				input.setSelectionRange(previousBoundary, previousBoundary);
				await user.keyboard(`[${previousKey}]`);
				expect(before).toHaveFocus();
			},
		);

		// when navigating through RTL text in real browsers the arrow keys for
		// moving the text insertion cursor is also reversed from LTR but this doesn't
		// work with testing library
		it.each<{ orientation: Orientation; nextKey: string; prevKey: string }>([
			{ orientation: 'horizontal', nextKey: ARROW_RIGHT, prevKey: ARROW_LEFT },
			{ orientation: 'vertical', nextKey: ARROW_DOWN, prevKey: ARROW_UP },
		])('orientation: $orientation', async ({ orientation, nextKey, prevKey }) => {
			const { user } = await render(
				svelte`
						<script lang="ts">let { orientation } = $props();</script>
						<Toolbar.Root {orientation}>
							<Toolbar.Button />
							<Toolbar.Input defaultValue="abcd" />
							<Toolbar.Button />
						</Toolbar.Root>
				`,
				{ props: { orientation } },
			);
			const input = screen.getByRole('textbox') as HTMLInputElement;
			const [button1, button2] = screen.getAllByRole('button');

			await user.keyboard('[Tab]');
			expect(button1).toHaveFocus();

			await user.keyboard(`[${nextKey}]`);
			expect(input).toHaveFocus();

			// Firefox doesn't support document.getSelection() in inputs
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(4);

			await user.keyboard(`[${ARROW_RIGHT}]`);
			await user.keyboard(`[${nextKey}]`);

			expect(button2).toHaveFocus();

			await user.keyboard(`[${prevKey}]`);
			expect(input).toHaveFocus();

			await user.keyboard(`[${ARROW_LEFT}]`);
			await user.keyboard(`[${prevKey}]`);

			expect(button1).toHaveFocus();
		});
	});

	describe.skipIf(isJSDOM)('disabled', () => {
		it('does not trap keyboard focus when disabled', async () => {
			const { user } = await render(
				svelte`
						<div>
							<Toolbar.Root>
								<Toolbar.Button data-testid="button" />
								<Toolbar.Input defaultValue="abcd" disabled />
							</Toolbar.Root>
							<button type="button" data-testid="after">
								after
							</button>
						</div>
				`,
			);

			const button = screen.getByTestId('button');
			const input = screen.getByRole('textbox');
			const after = screen.getByTestId('after');

			await user.keyboard('[Tab]');
			expect(button).toHaveFocus();

			await user.keyboard(`[${ARROW_RIGHT}]`);
			expect(input).toHaveFocus();

			// Tab must leave the toolbar instead of being trapped on the disabled input
			await user.keyboard('[Tab]');
			expect(after).toHaveFocus();

			await user.keyboard('[ShiftLeft>][Tab][/ShiftLeft]');
			expect(input).toHaveFocus();
		});

		it('does not block vertical roving focus when disabled', async () => {
			const { user } = await render(
				svelte`
						<Toolbar.Root orientation="vertical">
							<Toolbar.Button data-testid="button1" />
							<Toolbar.Input defaultValue="abcd" disabled />
							<Toolbar.Button data-testid="button2" />
						</Toolbar.Root>
				`,
			);

			const input = screen.getByRole('textbox');
			const button1 = screen.getByTestId('button1');
			const button2 = screen.getByTestId('button2');

			await user.keyboard('[Tab]');
			expect(button1).toHaveFocus();

			await user.keyboard(`[${ARROW_DOWN}]`);
			expect(input).toHaveFocus();

			// ArrowDown must move roving focus past the disabled input
			await user.keyboard(`[${ARROW_DOWN}]`);
			expect(button2).toHaveFocus();

			await user.keyboard(`[${ARROW_UP}]`);
			expect(input).toHaveFocus();

			await user.keyboard(`[${ARROW_UP}]`);
			expect(button1).toHaveFocus();
		});
	});

	describe('rendering NumberField', () => {
		// PENDING(number-field): the snapshot NumberField.Input does not render through a render snippet.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('renders NumberField.Input', async () => {
			await render(
				svelte`
						<Toolbar.Root>
							<NumberField.Root>
								<NumberField.Group>
									<Toolbar.Input>
										{#snippet render(props)}
											<NumberField.Input {...props} />
										{/snippet}
									</Toolbar.Input>
								</NumberField.Group>
							</NumberField.Root>
						</Toolbar.Root>
				`,
			);

			expect(screen.getByRole('textbox')).toHaveAttribute('aria-roledescription', 'Number field');
		});

		// PENDING(number-field): the snapshot NumberField.Input does not render through a render snippet.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('handles interactions', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
						<script lang="ts">let { onValueChange } = $props();</script>
						<Toolbar.Root>
							<NumberField.Root min={1} max={10} defaultValue={5} {onValueChange}>
								<NumberField.Group>
									<NumberField.Decrement />
									<Toolbar.Input>
										{#snippet render(props)}
											<NumberField.Input {...props} />
										{/snippet}
									</Toolbar.Input>
									<NumberField.Increment />
								</NumberField.Group>
							</NumberField.Root>
						</Toolbar.Root>
				`,
				{ props: { onValueChange } },
			);

			const input = screen.getByRole('textbox');

			await user.keyboard('[Tab]');
			expect(input).toHaveAttribute('tabindex', '0');
			expect(input).toHaveFocus();

			await user.keyboard(`[${ARROW_UP}]`);
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(6);

			await user.keyboard(`[${ARROW_DOWN}]`);
			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1][0]).toBe(5);
		});

		// PENDING(number-field): the snapshot NumberField.Input does not render through a render snippet.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('disabled state', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
						<script lang="ts">let { onValueChange } = $props();</script>
						<Toolbar.Root>
							<NumberField.Root min={1} max={10} defaultValue={5} {onValueChange}>
								<NumberField.Group>
									<NumberField.Decrement />
									<Toolbar.Input disabled>
										{#snippet render(props)}
											<NumberField.Input {...props} />
										{/snippet}
									</Toolbar.Input>
									<NumberField.Increment />
								</NumberField.Group>
							</NumberField.Root>
						</Toolbar.Root>
				`,
				{ props: { onValueChange } },
			);

			const input = screen.getByRole('textbox');

			expect(input).not.toHaveAttribute('disabled');
			expect(input).toHaveAttribute('data-disabled');
			expect(input).toHaveAttribute('aria-disabled', 'true');

			await user.keyboard('[Tab]');
			expect(input).toHaveAttribute('tabindex', '0');
			expect(input).toHaveFocus();

			await user.keyboard(`[${ARROW_UP}]`);
			await user.keyboard(`[${ARROW_DOWN}]`);
			expect(onValueChange.mock.calls.length).toBe(0);
		});
	});
});
