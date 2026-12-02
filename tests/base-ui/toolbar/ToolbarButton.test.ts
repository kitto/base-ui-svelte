// Ported from mui/base-ui packages/react/src/toolbar/button/ToolbarButton.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toolbar } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Toolbar.Button />', () => {
	const { render } = createRenderer();

	describeConformance(Toolbar.Button, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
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

	describe('prop: nativeButton', () => {
		it('custom element: dispatches real clicks from Space keyboard activation', async () => {
			const handleClick = vi.fn();
			const handleRenderClick = vi.fn();
			const handleCaptureClick = vi.fn();
			const handleAncestorClick = vi.fn();

			const { user } = await render(
				svelte`
						<script lang="ts">import { mergeProps } from '../../../src/index.js'; let { handleAncestorClick, handleClick, handleRenderClick, handleCaptureClick } = $props();</script>
						<div onclick={handleAncestorClick}>
							<Toolbar.Root>
								<Toolbar.Button nativeButton={false} onclick={handleClick}>
									{#snippet render(props)}
										{@const { children, ...rest } = props}
										<span {...mergeProps(rest, { onclick: handleRenderClick })} onclickcapture={handleCaptureClick}>
											{@render children?.()}
										</span>
									{/snippet}
									Save
								</Toolbar.Button>
							</Toolbar.Root>
						</div>
				`,
				{ props: { handleAncestorClick, handleClick, handleRenderClick, handleCaptureClick } },
			);

			const button = screen.getByRole('button', { name: 'Save' });

			await user.keyboard('[Tab]');
			expect(button).toHaveFocus();

			await user.keyboard('[Space]');

			expect(handleCaptureClick).toHaveBeenCalledTimes(1);
			expect(handleRenderClick).toHaveBeenCalledTimes(1);
			expect(handleClick).toHaveBeenCalledTimes(1);
			expect(handleAncestorClick).toHaveBeenCalledTimes(1);
		});

		it('custom element: dispatches real clicks from Enter keyboard activation', async () => {
			const handleClick = vi.fn();
			const handleRenderClick = vi.fn();
			const handleCaptureClick = vi.fn();
			const handleAncestorClick = vi.fn();

			const { user } = await render(
				svelte`
						<script lang="ts">import { mergeProps } from '../../../src/index.js'; let { handleAncestorClick, handleClick, handleRenderClick, handleCaptureClick } = $props();</script>
						<div onclick={handleAncestorClick}>
							<Toolbar.Root>
								<Toolbar.Button nativeButton={false} onclick={handleClick}>
									{#snippet render(props)}
										{@const { children, ...rest } = props}
										<span {...mergeProps(rest, { onclick: handleRenderClick })} onclickcapture={handleCaptureClick}>
											{@render children?.()}
										</span>
									{/snippet}
									Save
								</Toolbar.Button>
							</Toolbar.Root>
						</div>
				`,
				{ props: { handleAncestorClick, handleClick, handleRenderClick, handleCaptureClick } },
			);

			const button = screen.getByRole('button', { name: 'Save' });

			await user.keyboard('[Tab]');
			expect(button).toHaveFocus();

			await user.keyboard('[Enter]');

			expect(handleCaptureClick).toHaveBeenCalledTimes(1);
			expect(handleRenderClick).toHaveBeenCalledTimes(1);
			expect(handleClick).toHaveBeenCalledTimes(1);
			expect(handleAncestorClick).toHaveBeenCalledTimes(1);
		});
	});

	describe('prop: disabled', () => {
		it('disables the button', async () => {
			const handleClick = vi.fn();
			const handleMouseDown = vi.fn().mockName('handleMouseDown');
			const handlePointerDown = vi.fn();
			const handleKeyDown = vi.fn();

			const { user } = await render(
				svelte`
						<script lang="ts">let { handleClick, handleMouseDown, handlePointerDown, handleKeyDown } = $props();</script>
						<Toolbar.Root>
							<Toolbar.Button disabled onclick={handleClick} onmousedown={handleMouseDown} onpointerdown={handlePointerDown} onkeydown={handleKeyDown} />
						</Toolbar.Root>
				`,
				{ props: { handleClick, handleMouseDown, handlePointerDown, handleKeyDown } },
			);

			const button = screen.getByRole('button');

			expect(button).not.toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled');
			expect(button).toHaveAttribute('aria-disabled', 'true');

			await user.click(button);
			await user.keyboard(`[Space]`);
			await user.keyboard(`[Enter]`);
			expect(handleClick).toHaveBeenCalledTimes(0);
			expect(handleMouseDown).toHaveBeenCalledTimes(0);
			expect(handlePointerDown).toHaveBeenCalledTimes(0);
			expect(handleKeyDown).toHaveBeenCalledTimes(0);
		});

		it('uses the disabled attribute when focusableWhenDisabled is false', async () => {
			await render(
				svelte`
						<Toolbar.Root>
							<Toolbar.Button disabled focusableWhenDisabled={false} />
						</Toolbar.Root>
				`,
			);

			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled');
			expect(button).not.toHaveAttribute('aria-disabled');
		});

		it.skipIf(isJSDOM)('allows hover handlers while blocking activation', async () => {
			const handleClick = vi.fn();
			const handleMouseMove = vi.fn();

			const { user } = await render(
				svelte`
						<script lang="ts">let { handleClick, handleMouseMove } = $props();</script>
						<Toolbar.Root>
							<Toolbar.Button disabled onclick={handleClick} onmousemove={handleMouseMove} />
						</Toolbar.Root>
				`,
				{ props: { handleClick, handleMouseMove } },
			);

			const button = screen.getByRole('button');

			expect(button).not.toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled');
			expect(button).toHaveAttribute('aria-disabled', 'true');

			await user.hover(button);

			expect(handleMouseMove).toHaveBeenCalled();

			await user.click(button);

			expect(handleClick).toHaveBeenCalledTimes(0);
		});
	});

	describe('rendering other Base UI components', () => {
		describe('Switch', () => {
			it('renders a switch', async () => {
				vi.spyOn(console, 'error')
					.mockName('console.error')
					.mockImplementation(() => {});

				await render(
					svelte`
							<Toolbar.Root>
								<Toolbar.Button data-testid="button">
									{#snippet render(props)}
										<Switch.Root {...props} />
									{/snippet}
								</Toolbar.Button>
							</Toolbar.Root>
					`,
				);

				expect(console.error).toHaveBeenCalledTimes(1);
				expect(console.error).toHaveBeenCalledWith(
					expect.stringContaining(
						'Base UI: A component that acts as a button expected a native <button> because ' +
							'the `nativeButton` prop is true. Rendering a non-<button> removes native button semantics, ' +
							'which can impact forms and accessibility. Use a real <button> in the `render` prop, or ' +
							'set `nativeButton` to `false`.',
					),
				);

				expect(screen.getByTestId('button')).toBe(screen.getByRole('switch'));
			});

			it('handles interactions', async () => {
				vi.spyOn(console, 'error')
					.mockName('console.error')
					.mockImplementation(() => {});

				const handleCheckedChange = vi.fn();
				const handleClick = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { handleClick, handleCheckedChange } = $props();</script>
							<Toolbar.Root>
								<Toolbar.Button onclick={handleClick}>
									{#snippet render(props)}
										<Switch.Root {...props} defaultChecked={false} onCheckedChange={handleCheckedChange} />
									{/snippet}
								</Toolbar.Button>
							</Toolbar.Root>
					`,
					{ props: { handleClick, handleCheckedChange } },
				);

				expect(console.error).toHaveBeenCalledTimes(1);
				expect(console.error).toHaveBeenCalledWith(
					expect.stringContaining(
						'Base UI: A component that acts as a button expected a native <button> because ' +
							'the `nativeButton` prop is true. Rendering a non-<button> removes native button semantics, ' +
							'which can impact forms and accessibility. Use a real <button> in the `render` prop, or ' +
							'set `nativeButton` to `false`.',
					),
				);

				const switchElement = screen.getByRole('switch');
				expect(switchElement).toHaveAttribute('data-unchecked');

				await user.keyboard('[Tab]');
				expect(switchElement).toHaveAttribute('tabindex', '0');

				await user.click(switchElement);
				expect(handleCheckedChange).toHaveBeenCalledTimes(1);
				expect(handleClick).toHaveBeenCalledTimes(1);
				expect(switchElement).toHaveAttribute('data-checked');

				await user.keyboard('[Enter]');
				expect(handleCheckedChange).toHaveBeenCalledTimes(2);
				expect(handleClick).toHaveBeenCalledTimes(2);
				expect(switchElement).toHaveAttribute('data-unchecked');

				await user.keyboard('[Space]');
				expect(handleCheckedChange).toHaveBeenCalledTimes(3);
				expect(handleClick).toHaveBeenCalledTimes(3);
				expect(switchElement).toHaveAttribute('data-checked');
			});

			it('disabled state', async () => {
				vi.spyOn(console, 'error')
					.mockName('console.error')
					.mockImplementation(() => {});

				const handleCheckedChange = vi.fn();
				const handleClick = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { handleClick, handleCheckedChange } = $props();</script>
							<Toolbar.Root>
								<Toolbar.Button disabled onclick={handleClick}>
									{#snippet render(props)}
										<Switch.Root {...props} onCheckedChange={handleCheckedChange} />
									{/snippet}
								</Toolbar.Button>
							</Toolbar.Root>
					`,
					{ props: { handleClick, handleCheckedChange } },
				);

				expect(console.error).toHaveBeenCalledTimes(1);
				expect(console.error).toHaveBeenCalledWith(
					expect.stringContaining(
						'Base UI: A component that acts as a button expected a native <button> because ' +
							'the `nativeButton` prop is true. Rendering a non-<button> removes native button semantics, ' +
							'which can impact forms and accessibility. Use a real <button> in the `render` prop, or ' +
							'set `nativeButton` to `false`.',
					),
				);

				const switchElement = screen.getByRole('switch');

				expect(switchElement).not.toHaveAttribute('disabled');
				expect(switchElement).toHaveAttribute('data-disabled');
				expect(switchElement).toHaveAttribute('aria-disabled', 'true');

				await user.keyboard('[Tab]');
				expect(switchElement).toHaveAttribute('tabindex', '0');

				await user.keyboard('[Enter]');
				expect(handleCheckedChange).toHaveBeenCalledTimes(0);
				expect(handleClick).toHaveBeenCalledTimes(0);

				await user.keyboard('[Space]');
				expect(handleCheckedChange).toHaveBeenCalledTimes(0);
				expect(handleClick).toHaveBeenCalledTimes(0);

				await user.click(switchElement);
				expect(handleCheckedChange).toHaveBeenCalledTimes(0);
				expect(handleClick).toHaveBeenCalledTimes(0);
			});
		});

		describe('Menu', () => {
			it('renders a menu trigger', async () => {
				await render(
					svelte`
							<Toolbar.Root>
								<Menu.Root>
									<Toolbar.Button data-testid="button">
										{#snippet render(props)}
											<Menu.Trigger {...props}>Toggle</Menu.Trigger>
										{/snippet}
									</Toolbar.Button>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Item data-testid="item-1">1</Menu.Item>
												<Menu.Item data-testid="item-2">2</Menu.Item>
												<Menu.Item data-testid="item-3">3</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
							</Toolbar.Root>
					`,
				);

				expect(screen.getByTestId('button')).toHaveAttribute('aria-haspopup', 'menu');
			});

			it('handles interactions', async () => {
				const handleOpenChange = vi.fn();
				const handleClick = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { handleOpenChange, handleClick } = $props();</script>
							<Toolbar.Root>
								<Menu.Root onOpenChange={handleOpenChange}>
									<Toolbar.Button data-testid="button" onclick={handleClick}>
										{#snippet render(props)}
											<Menu.Trigger {...props}>Toggle</Menu.Trigger>
										{/snippet}
									</Toolbar.Button>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Item data-testid="item-1">1</Menu.Item>
												<Menu.Item data-testid="item-2">2</Menu.Item>
												<Menu.Item data-testid="item-3">3</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
							</Toolbar.Root>
					`,
					{ props: { handleOpenChange, handleClick } },
				);

				expect(screen.queryByRole('menu')).toBe(null);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();

				await user.keyboard('[Enter]');
				expect(handleClick).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(screen.queryByRole('menu')).not.toBe(null);

				await waitFor(() => {
					expect(screen.getByTestId('item-1')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-2')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-3')).toHaveFocus();
				});

				await user.keyboard('[ArrowUp]');
				await waitFor(() => {
					expect(screen.getByTestId('item-2')).toHaveFocus();
				});

				await user.keyboard('[Escape]');
				await waitFor(() => {
					expect(screen.queryByRole('menu')).toBe(null);
				});

				expect(handleOpenChange).toHaveBeenCalledTimes(2);

				await waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it('disabled state', async () => {
				const handleOpenChange = vi.fn();
				const handleClick = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { handleOpenChange, handleClick } = $props();</script>
							<Toolbar.Root>
								<Menu.Root onOpenChange={handleOpenChange}>
									<Toolbar.Button data-testid="button" disabled onclick={handleClick}>
										{#snippet render(props)}
											<Menu.Trigger {...props}>Toggle</Menu.Trigger>
										{/snippet}
									</Toolbar.Button>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Item data-testid="item-1">1</Menu.Item>
												<Menu.Item data-testid="item-2">2</Menu.Item>
												<Menu.Item data-testid="item-3">3</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
							</Toolbar.Root>
					`,
					{ props: { handleOpenChange, handleClick } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				expect(trigger).not.toHaveAttribute('disabled');
				expect(trigger).toHaveAttribute('data-disabled');
				expect(trigger).toHaveAttribute('aria-disabled', 'true');

				expect(screen.queryByRole('menu')).toBe(null);

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();

				await user.keyboard('[Enter]');
				await user.keyboard('[Space]');
				await user.keyboard('[ArrowUp]');
				await user.keyboard('[ArrowDown]');

				expect(handleClick).toHaveBeenCalledTimes(0);
				expect(handleOpenChange).toHaveBeenCalledTimes(0);
				expect(screen.queryByRole('menu')).toBe(null);
			});
		});

		describe('Select', () => {
			it('renders a select trigger', async () => {
				await render(
					svelte`
							<Toolbar.Root>
								<Select.Root defaultValue="a">
									<Toolbar.Button data-testid="button">
										{#snippet render(props)}
											<Select.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<Select.Portal>
										<Select.Positioner>
											<Select.Popup>
												<Select.Item value="a">a</Select.Item>
												<Select.Item value="b">b</Select.Item>
											</Select.Popup>
										</Select.Positioner>
									</Select.Portal>
								</Select.Root>
							</Toolbar.Root>
					`,
				);

				const trigger = screen.getByTestId('button');
				expect(trigger).toBe(screen.getByRole('combobox'));
				expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
			});

			// PENDING(select): needs Select at Base UI 1.9, which forwards Toolbar.Button's props through
			// its trigger.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('handles interactions', async () => {
				const handleValueChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { handleValueChange } = $props();</script>
							<Toolbar.Root>
								<Select.Root defaultValue="a" onValueChange={handleValueChange}>
									<Toolbar.Button data-testid="button">
										{#snippet render(props)}
											<Select.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<Select.Portal>
										<Select.Positioner>
											<Select.Popup data-testid="popup">
												<Select.Item value="a" data-testid="item-a">
													a
												</Select.Item>
												<Select.Item value="b" data-testid="item-b">
													b
												</Select.Item>
											</Select.Popup>
										</Select.Positioner>
									</Select.Portal>
								</Select.Root>
							</Toolbar.Root>
					`,
					{ props: { handleValueChange } },
				);

				expect(screen.queryByRole('listbox')).toBe(null);

				const trigger = screen.getByTestId('button');
				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();

				await user.keyboard('[ArrowDown]');
				expect(screen.queryByRole('listbox')).toBe(screen.getByTestId('popup'));
				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();
				});

				await user.keyboard('[Enter]');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				await waitFor(() => {
					expect(trigger).toHaveFocus();
				});

				expect(handleValueChange).toHaveBeenCalledTimes(1);
				expect(handleValueChange).toHaveBeenCalledWith('b', expect.anything());
			});

			// PENDING(select): needs Select at Base UI 1.9, which forwards Toolbar.Button's props through
			// its trigger.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('disabled state', async () => {
				await expect(async () => {
					const onValueChange = vi.fn();
					const onOpenChange = vi.fn();
					const { user } = await render(
						svelte`
								<script lang="ts">let { onValueChange, onOpenChange } = $props();</script>
								<Toolbar.Root>
									<Select.Root defaultValue="a" {onValueChange} {onOpenChange}>
										<Toolbar.Button disabled>
											{#snippet render(props)}
												<Select.Trigger {...props} nativeButton={false} />
											{/snippet}
										</Toolbar.Button>
										<Select.Portal>
											<Select.Positioner>
												<Select.Popup>
													<Select.Item value="a" />
													<Select.Item value="b" />
												</Select.Popup>
											</Select.Positioner>
										</Select.Portal>
									</Select.Root>
								</Toolbar.Root>
						`,
						{ props: { onValueChange, onOpenChange } },
					);

					expect(screen.queryByRole('listbox')).toBe(null);

					const trigger = screen.getByRole('combobox');
					expect(trigger).not.toHaveAttribute('disabled');
					expect(trigger).toHaveAttribute('data-disabled');
					expect(trigger).toHaveAttribute('aria-disabled', 'true');

					await user.keyboard('[Tab]');
					expect(trigger).toHaveFocus();

					expect(onOpenChange).toHaveBeenCalledTimes(0);
					expect(onValueChange).toHaveBeenCalledTimes(0);

					await user.keyboard('[ArrowUp]');
					await user.keyboard('[ArrowDown]');
					await user.keyboard('[Enter]');
					await user.keyboard('[Space]');

					expect(onOpenChange).toHaveBeenCalledTimes(0);
					expect(onValueChange).toHaveBeenCalledTimes(0);
				}).toErrorDev([
					'Base UI: A component that acts as a button expected a non-<button> because ' +
						'the `nativeButton` prop is false. Rendering a <button> keeps native behavior while Base UI ' +
						'applies non-native attributes and handlers, which can add unintended extra attributes ' +
						'(such as `role` or `aria-disabled`). Use a non-<button> in the `render` prop, or set ' +
						'`nativeButton` to `true`.',
				]);
			});
		});

		describe('Dialog', () => {
			it('renders a dialog trigger', async () => {
				await render(
					svelte`
							<Toolbar.Root>
								<Dialog.Root modal={false}>
									<Toolbar.Button>
										{#snippet render(props)}
											<Dialog.Trigger {...props} data-testid="trigger" />
										{/snippet}
									</Toolbar.Button>
									<Dialog.Portal>
										<Dialog.Backdrop />
										<Dialog.Popup>
											<Dialog.Title>title text</Dialog.Title>
										</Dialog.Popup>
									</Dialog.Portal>
								</Dialog.Root>
							</Toolbar.Root>
					`,
				);

				expect(screen.getByTestId('trigger')).toBe(screen.getByRole('button'));
			});

			it('handles interactions', async () => {
				const onOpenChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onOpenChange } = $props();</script>
							<Toolbar.Root>
								<Dialog.Root modal={false} {onOpenChange}>
									<Toolbar.Button>
										{#snippet render(props)}
											<Dialog.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<Dialog.Portal>
										<Dialog.Backdrop />
										<Dialog.Popup>
											<Dialog.Title>title text</Dialog.Title>
										</Dialog.Popup>
									</Dialog.Portal>
								</Dialog.Root>
							</Toolbar.Root>
					`,
					{ props: { onOpenChange } },
				);

				expect(screen.queryByText('title text')).toBe(null);

				const trigger = screen.getByRole('button');
				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Enter]');
				expect(screen.queryByText('title text')).not.toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

				await user.keyboard('[Escape]');
				expect(screen.queryByText('title text')).toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());

				await waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it('disabled state', async () => {
				const onOpenChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onOpenChange } = $props();</script>
							<Toolbar.Root>
								<Dialog.Root modal={false} {onOpenChange}>
									<Toolbar.Button disabled>
										{#snippet render(props)}
											<Dialog.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<Dialog.Portal>
										<Dialog.Backdrop />
										<Dialog.Popup>
											<Dialog.Title>title text</Dialog.Title>
										</Dialog.Popup>
									</Dialog.Portal>
								</Dialog.Root>
							</Toolbar.Root>
					`,
					{ props: { onOpenChange } },
				);

				expect(screen.queryByText('title text')).toBe(null);

				const trigger = screen.getByRole('button');
				expect(trigger).not.toHaveAttribute('disabled');
				expect(trigger).toHaveAttribute('data-disabled');
				expect(trigger).toHaveAttribute('aria-disabled', 'true');

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Enter]');
				await user.keyboard('[Space]');
				await user.keyboard('[ArrowUp]');
				await user.keyboard('[ArrowDown]');
				expect(onOpenChange).toHaveBeenCalledTimes(0);
			});

			it('prevents composite keydowns from escaping', async () => {
				const { user } = await render(
					svelte`
							<Toolbar.Root>
								<Dialog.Root modal={false}>
									<Toolbar.Button>
										{#snippet render(props)}
											<Dialog.Trigger {...props} />
										{/snippet}
										dialog
									</Toolbar.Button>
									<Dialog.Portal>
										<Dialog.Popup />
									</Dialog.Portal>
								</Dialog.Root>

								<Toolbar.Button>empty</Toolbar.Button>
							</Toolbar.Root>
					`,
				);

				expect(screen.queryByRole('dialog')).toBe(null);

				const trigger = screen.getByRole('button', { name: 'dialog' });
				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toHaveFocus();
				});

				await user.keyboard('{ArrowRight}');

				expect(screen.getByRole('dialog')).toHaveFocus();
				expect(screen.getByRole('button', { name: 'empty' })).not.toHaveFocus();
			});
		});

		describe('AlertDialog', () => {
			// AlertDialog.Trigger is Dialog.Trigger, so rendering and the disabled state are covered by the
			// Dialog block. That block uses `modal={false}`, so the modal cases live here: opening moves
			// focus into a modal popup, and closing must return it to the Toolbar.Button trigger.
			it('handles interactions', async () => {
				const onOpenChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onOpenChange } = $props();</script>
							<Toolbar.Root>
								<AlertDialog.Root {onOpenChange}>
									<Toolbar.Button>
										{#snippet render(props)}
											<AlertDialog.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<AlertDialog.Portal>
										<AlertDialog.Backdrop />
										<AlertDialog.Popup>
											<AlertDialog.Title>title text</AlertDialog.Title>
										</AlertDialog.Popup>
									</AlertDialog.Portal>
								</AlertDialog.Root>
							</Toolbar.Root>
					`,
					{ props: { onOpenChange } },
				);

				expect(screen.queryByText('title text')).toBe(null);

				const trigger = screen.getByRole('button');
				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Enter]');
				expect(screen.queryByText('title text')).not.toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

				await waitFor(() => {
					expect(screen.getByRole('alertdialog')).toHaveFocus();
				});

				await user.keyboard('[Escape]');
				expect(screen.queryByText('title text')).toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());

				await waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it('prevents composite keydowns from escaping', async () => {
				const { user } = await render(
					svelte`
							<Toolbar.Root>
								<AlertDialog.Root>
									<Toolbar.Button>
										{#snippet render(props)}
											<AlertDialog.Trigger {...props} />
										{/snippet}
										dialog
									</Toolbar.Button>
									<AlertDialog.Portal>
										<AlertDialog.Popup />
									</AlertDialog.Portal>
								</AlertDialog.Root>

								<Toolbar.Button>empty</Toolbar.Button>
							</Toolbar.Root>
					`,
				);

				expect(screen.queryByRole('alertdialog')).toBe(null);

				const trigger = screen.getByRole('button', { name: 'dialog' });
				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('alertdialog')).toHaveFocus();
				});

				await user.keyboard('{ArrowRight}');

				expect(screen.getByRole('alertdialog')).toHaveFocus();
				expect(screen.getByRole('button', { name: 'empty', hidden: true })).not.toHaveFocus();
			});
		});

		describe('Popover', () => {
			it('renders a popover trigger', async () => {
				await render(
					svelte`
							<Toolbar.Root>
								<Popover.Root>
									<Toolbar.Button>
										{#snippet render(props)}
											<Popover.Trigger {...props} data-testid="trigger" />
										{/snippet}
									</Toolbar.Button>
									<Popover.Portal>
										<Popover.Positioner>
											<Popover.Popup>Content</Popover.Popup>
										</Popover.Positioner>
									</Popover.Portal>
								</Popover.Root>
							</Toolbar.Root>
					`,
				);

				expect(screen.getByTestId('trigger')).toBe(screen.getByRole('button'));
				expect(screen.getByRole('button')).toHaveAttribute('aria-haspopup', 'dialog');
			});

			it('handles interactions', async () => {
				const onOpenChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onOpenChange } = $props();</script>
							<Toolbar.Root>
								<Popover.Root {onOpenChange}>
									<Toolbar.Button>
										{#snippet render(props)}
											<Popover.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<Popover.Portal>
										<Popover.Positioner>
											<Popover.Popup>Content</Popover.Popup>
										</Popover.Positioner>
									</Popover.Portal>
								</Popover.Root>
							</Toolbar.Root>
					`,
					{ props: { onOpenChange } },
				);

				expect(screen.queryByText('Content')).toBe(null);

				const trigger = screen.getByRole('button');
				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Enter]');
				expect(screen.queryByText('Content')).not.toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

				await user.keyboard('[Escape]');
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());
				await waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it('disabled state', async () => {
				const onOpenChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onOpenChange } = $props();</script>
							<Toolbar.Root>
								<Popover.Root {onOpenChange}>
									<Toolbar.Button disabled>
										{#snippet render(props)}
											<Popover.Trigger {...props} />
										{/snippet}
									</Toolbar.Button>
									<Popover.Portal>
										<Popover.Positioner>
											<Popover.Popup>Content</Popover.Popup>
										</Popover.Positioner>
									</Popover.Portal>
								</Popover.Root>
							</Toolbar.Root>
					`,
					{ props: { onOpenChange } },
				);

				expect(screen.queryByText('Content')).toBe(null);

				const trigger = screen.getByRole('button');
				expect(trigger).not.toHaveAttribute('disabled');
				expect(trigger).toHaveAttribute('data-disabled');
				expect(trigger).toHaveAttribute('aria-disabled', 'true');

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Enter]');
				await user.keyboard('[Space]');
				await user.keyboard('[ArrowUp]');
				await user.keyboard('[ArrowDown]');
				expect(onOpenChange).toHaveBeenCalledTimes(0);
			});
		});

		describe('Toggle and ToggleGroup', () => {
			it('renders toggle and toggle group', async () => {
				await render(
					svelte`
							<Toolbar.Root>
								<Toolbar.Button value="apple">
									{#snippet render(props)}
										<Toggle {...props} />
									{/snippet}
								</Toolbar.Button>
								<ToggleGroup>
									<Toolbar.Button value="one">
										{#snippet render(props)}
											<Toggle {...props} />
										{/snippet}
									</Toolbar.Button>
									<Toolbar.Button value="two">
										{#snippet render(props)}
											<Toggle {...props} />
										{/snippet}
									</Toolbar.Button>
								</ToggleGroup>
							</Toolbar.Root>
					`,
				);

				expect(screen.getAllByRole('button').length).toBe(3);
				screen.getAllByRole('button').forEach((button) => {
					expect(button).toHaveAttribute('aria-pressed');
				});
			});

			it('handles interactions', async () => {
				const onPressedChange = vi.fn();
				const { user } = await render(
					svelte`
								<script lang="ts">let { onPressedChange } = $props();</script>
							<Toolbar.Root>
								<Toolbar.Button value="apple">
									{#snippet render(props)}
										<Toggle {...props} onPressedChange={onPressedChange} />
									{/snippet}
								</Toolbar.Button>
								<ToggleGroup>
									<Toolbar.Button value="one">
										{#snippet render(props)}
											<Toggle {...props} onPressedChange={onPressedChange} />
										{/snippet}
									</Toolbar.Button>
									<Toolbar.Button value="two">
										{#snippet render(props)}
											<Toggle {...props} onPressedChange={onPressedChange} />
										{/snippet}
									</Toolbar.Button>
								</ToggleGroup>
							</Toolbar.Root>
					`,
					{ props: { onPressedChange } },
				);

				const [button1, button2, button3] = screen.getAllByRole('button');

				[button1, button2, button3].forEach((button) => {
					expect(button).toHaveAttribute('aria-pressed', 'false');
				});
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(button1).toHaveFocus();
				});

				await user.keyboard('[Enter]');
				expect(onPressedChange).toHaveBeenCalledTimes(1);
				expect(button1).toHaveAttribute('aria-pressed', 'true');

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(button2).toHaveFocus();
				});

				await user.keyboard('[Space]');
				expect(onPressedChange).toHaveBeenCalledTimes(2);
				expect(button2).toHaveAttribute('aria-pressed', 'true');

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(button3).toHaveFocus();
				});

				await user.keyboard('[Enter]');
				expect(onPressedChange).toHaveBeenCalledTimes(3);
				expect(button3).toHaveAttribute('aria-pressed', 'true');
			});

			it('disabled state', async () => {
				const onPressedChange = vi.fn();
				const { user } = await render(
					svelte`
								<script lang="ts">let { onPressedChange } = $props();</script>
							<Toolbar.Root>
								<Toolbar.Button disabled value="apple">
									{#snippet render(props)}
										<Toggle {...props} onPressedChange={onPressedChange} />
									{/snippet}
								</Toolbar.Button>
								<ToggleGroup>
									<Toolbar.Button disabled value="one">
										{#snippet render(props)}
											<Toggle {...props} onPressedChange={onPressedChange} />
										{/snippet}
									</Toolbar.Button>
									<Toolbar.Button disabled value="two">
										{#snippet render(props)}
											<Toggle {...props} onPressedChange={onPressedChange} />
										{/snippet}
									</Toolbar.Button>
								</ToggleGroup>
							</Toolbar.Root>
					`,
					{ props: { onPressedChange } },
				);
				const [button1, button2, button3] = screen.getAllByRole('button');

				[button1, button2, button3].forEach((button) => {
					expect(button).toHaveAttribute('aria-pressed', 'false');
					expect(button).not.toHaveAttribute('disabled');
					expect(button).toHaveAttribute('data-disabled');
					expect(button).toHaveAttribute('aria-disabled', 'true');
				});
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(button1).toHaveFocus();
				});
				await user.keyboard('[Enter]');
				await user.keyboard('[Space]');
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(button2).toHaveFocus();
				});
				await user.keyboard('[Enter]');
				await user.keyboard('[Space]');
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(button3).toHaveFocus();
				});
				await user.keyboard('[Enter]');
				await user.keyboard('[Space]');
				expect(onPressedChange).toHaveBeenCalledTimes(0);
			});

			it('navigates and selects direct ToggleGroup > Toggle children', async () => {
				const onValueChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onValueChange } = $props();</script>
							<Toolbar.Root>
								<ToggleGroup defaultValue={['one']} {onValueChange}>
									<Toggle value="one" data-testid="one" />
									<Toggle value="two" data-testid="two" />
									<Toggle value="three" data-testid="three" />
								</ToggleGroup>
							</Toolbar.Root>
					`,
					{ props: { onValueChange } },
				);

				const one = screen.getByTestId('one');
				const two = screen.getByTestId('two');
				const three = screen.getByTestId('three');

				expect(one).toHaveAttribute('aria-pressed', 'true');

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(one).toHaveFocus();
				});

				// toggles past the first must be reachable (previously treated as disabled)
				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(two).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(three).toHaveFocus();
				});

				await user.keyboard('[Enter]');
				expect(onValueChange).toHaveBeenCalledTimes(1);
				// exclusive selection replaces the previous value
				expect(onValueChange.mock.calls[0][0]).toEqual(['three']);
				expect(one).toHaveAttribute('aria-pressed', 'false');
				expect(three).toHaveAttribute('aria-pressed', 'true');
			});

			it.skipIf(isJSDOM)('skips disabled direct ToggleGroup > Toggle children', async () => {
				const { user } = await render(
					svelte`
							<Toolbar.Root>
								<ToggleGroup>
									<Toggle value="one" data-testid="one" />
									<Toggle value="two" data-testid="two" disabled />
									<Toggle value="three" data-testid="three" />
								</ToggleGroup>
							</Toolbar.Root>
					`,
				);

				const one = screen.getByTestId('one');
				const two = screen.getByTestId('two');
				const three = screen.getByTestId('three');

				expect(two).toBeDisabled();

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(one).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(three).toHaveFocus();
				});
				expect(two).not.toHaveAttribute('tabindex', '0');
			});

			it('supports multiple selection for direct ToggleGroup > Toggle children', async () => {
				const onValueChange = vi.fn();
				const { user } = await render(
					svelte`
							<script lang="ts">let { onValueChange } = $props();</script>
							<Toolbar.Root>
								<ToggleGroup multiple defaultValue={['one']} {onValueChange}>
									<Toggle value="one" data-testid="one" />
									<Toggle value="two" data-testid="two" />
								</ToggleGroup>
							</Toolbar.Root>
					`,
					{ props: { onValueChange } },
				);

				const one = screen.getByTestId('one');
				const two = screen.getByTestId('two');

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(one).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(two).toHaveFocus();
				});

				await user.keyboard('[Enter]');
				expect(onValueChange.mock.calls[0][0]).toEqual(['one', 'two']);
				expect(one).toHaveAttribute('aria-pressed', 'true');
				expect(two).toHaveAttribute('aria-pressed', 'true');
			});

			it('supports a controlled ToggleGroup value', async () => {
				const { user } = await render(svelte`
					<script lang="ts">
						let value = $state<string[]>([]);
					</script>
					<Toolbar.Root>
						<ToggleGroup {value} onValueChange={(next) => (value = next)}>
							<Toggle value="one" data-testid="one" />
							<Toggle value="two" data-testid="two" />
						</ToggleGroup>
					</Toolbar.Root>
				`);
				const one = screen.getByTestId('one');

				expect(one).toHaveAttribute('aria-pressed', 'false');

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(one).toHaveFocus();
				});

				await user.keyboard('[Enter]');
				expect(one).toHaveAttribute('aria-pressed', 'true');
			});

			it('disables direct ToggleGroup children when Toolbar.Group is disabled', async () => {
				const { user } = await render(
					svelte`
							<Toolbar.Root>
								<Toolbar.Button data-testid="before" />
								<Toolbar.Group disabled>
									<ToggleGroup>
										<Toggle value="one" data-testid="one" />
										<Toggle value="two" data-testid="two" />
									</ToggleGroup>
								</Toolbar.Group>
								<Toolbar.Button data-testid="after" />
							</Toolbar.Root>
					`,
				);

				const before = screen.getByTestId('before');
				const one = screen.getByTestId('one');
				const two = screen.getByTestId('two');
				const after = screen.getByTestId('after');

				[one, two].forEach((toggle) => {
					expect(toggle).toBeDisabled();
					expect(toggle).toHaveAttribute('data-disabled');
				});

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(before).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(after).toHaveFocus();
				});
				expect(one).not.toHaveAttribute('tabindex', '0');
				expect(two).not.toHaveAttribute('tabindex', '0');
			});

			it.skipIf(isJSDOM)('skips a direct Toggle that becomes disabled at runtime', async () => {
				const { user, setProps } = await render(
					svelte`
						<script lang="ts">let { twoDisabled } = $props();</script>
						<Toolbar.Root>
							<ToggleGroup>
								<Toggle value="one" data-testid="one" />
								<Toggle value="two" data-testid="two" disabled={twoDisabled} />
								<Toggle value="three" data-testid="three" />
							</ToggleGroup>
						</Toolbar.Root>
					`,
					{ props: { twoDisabled: undefined as boolean | undefined } },
				);

				const one = screen.getByTestId('one');
				const three = screen.getByTestId('three');

				await user.keyboard('[Tab]');
				await waitFor(() => {
					expect(one).toHaveFocus();
				});

				await setProps({ twoDisabled: true });

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(three).toHaveFocus();
				});
			});
		});
	});
});
