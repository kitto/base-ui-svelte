// Ported from mui/base-ui packages/react/src/combobox/chip-remove/ComboboxChipRemove.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';
import { act, fireEvent, screen, waitFor } from '../../utils/index.js';

describe('<Combobox.ChipRemove />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.ChipRemove, () => ({
		refInstanceof: window.HTMLButtonElement,
		button: true,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Combobox.Root multiple>
    		<Combobox.Chips>
    			<Combobox.Chip>
    				<Part {...partProps} bind:ref />
    			</Combobox.Chip>
    		</Combobox.Chips>
    	</Combobox.Root>
    `,
	}));

	it('throws a descriptive error when rendered outside <Combobox.Chip>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
          	<Combobox.Root multiple>
          		<Combobox.Chips>
          			<Combobox.ChipRemove />
          		</Combobox.Chips>
          	</Combobox.Root>
          `,
				),
			).rejects.toThrow(
				'Base UI: ComboboxChipContext is missing. ComboboxChip parts must be placed within <Combobox.Chip>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe('prop: disabled', () => {
		it('should render disabled attribute when disabled', async () => {
			await render(
				svelte`
        	<Combobox.Root multiple disabled>
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
			);

			const remove = screen.getByTestId('remove');
			expect(remove).toHaveAttribute('aria-disabled', 'true');
		});

		it('should not remove chip when disabled', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root multiple disabled defaultValue={['apple', 'banana']} onValueChange={handleValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Chips>
        			<Combobox.Chip data-testid="chip-apple">
        				apple
        				<Combobox.ChipRemove data-testid="remove-apple" />
        			</Combobox.Chip>
        			<Combobox.Chip data-testid="chip-banana">
        				banana
        				<Combobox.ChipRemove data-testid="remove-banana" />
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const removeApple = screen.getByTestId('remove-apple');

			await user.click(removeApple);

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(screen.getByTestId('chip-apple')).not.toBe(null);
		});
	});

	describe('prop: readOnly', () => {
		it('should not remove chip when readOnly', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root multiple readOnly defaultValue={['apple', 'banana']} onValueChange={handleValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Chips>
        			<Combobox.Chip data-testid="chip-apple">
        				apple
        				<Combobox.ChipRemove data-testid="remove-apple" />
        			</Combobox.Chip>
        			<Combobox.Chip data-testid="chip-banana">
        				banana
        				<Combobox.ChipRemove data-testid="remove-banana" />
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const removeApple = screen.getByTestId('remove-apple');

			await user.click(removeApple);

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(screen.getByTestId('chip-apple')).not.toBe(null);
		});

		it('should be focusable but not functional when readOnly', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple readOnly>
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove" />
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
			);

			const remove = screen.getByTestId('remove');

			// Should be focusable
			await act(async () => {
				remove.focus();
			});
			expect(remove).toHaveFocus();

			// But should not trigger action
			await user.keyboard('{Enter}');
			expect(screen.getByTestId('remove')).not.toBe(null);
		});
	});

	describe('interaction behavior', () => {
		it('should remove chip on click when enabled', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultValue={['apple', 'banana']} onValueChange={handleValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Chips>
        			<Combobox.Chip data-testid="chip-apple">
        				apple
        				<Combobox.ChipRemove data-testid="remove-apple" />
        			</Combobox.Chip>
        			<Combobox.Chip data-testid="chip-banana">
        				banana
        				<Combobox.ChipRemove data-testid="remove-banana" />
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const removeApple = screen.getByTestId('remove-apple');

			await user.click(removeApple);

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(['banana']);
		});

		it('should focus input after removing chip', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple defaultValue={['apple']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove" />
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
			);

			const remove = screen.getByTestId('remove');
			const input = screen.getByTestId('input');

			await user.click(remove);

			expect(input).toHaveFocus();
		});

		it('should keep the popup open while removing a chip', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Trigger>Open</Combobox.Trigger>
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove" />
        			</Combobox.Chip>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByRole('button', { name: 'Open' }));
			await screen.findByRole('listbox');

			await user.click(screen.getByTestId('remove'));

			await screen.findByRole('listbox');
			expect(screen.getByTestId('input')).toHaveFocus();
		});

		it('keeps a popup input focused when removing a chip rendered outside the popup', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
        		<Combobox.Chips>
        			<Combobox.Value>
        				{#snippet children(value: string[])}
        					{#each value as item (item)}
        						<Combobox.Chip>
        							{item}
        							<Combobox.ChipRemove data-testid="remove-{item}" />
        						</Combobox.Chip>
        					{/each}
        				{/snippet}
        			</Combobox.Value>
        		</Combobox.Chips>
        		<Combobox.Trigger>Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByRole('combobox'));
			const input = await screen.findByTestId('input');
			await waitFor(() => expect(input).toHaveFocus());

			await user.click(screen.getByTestId('remove-apple'));

			expect(screen.queryByTestId('remove-apple')).toBe(null);
			expect(screen.getByRole('dialog')).not.toBe(null);
			expect(input).toHaveFocus();
			expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
				'aria-selected',
				'false',
			);
		});

		it('should prevent event propagation', async () => {
			const handleChipClick = vi.fn();
			const handleRemoveClick = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleChipClick, handleRemoveClick } = $props(); </script>
        	<Combobox.Root multiple defaultValue={['apple']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Chips>
        			<Combobox.Chip onclick={handleChipClick}>
        				apple
        				<Combobox.ChipRemove data-testid="remove" onclick={handleRemoveClick} />
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { handleChipClick, handleRemoveClick } },
			);

			const remove = screen.getByTestId('remove');

			await user.click(remove);

			// Remove click should happen but not propagate to chip
			expect(handleRemoveClick.mock.calls.length).toBe(1);
			expect(handleChipClick.mock.calls.length).toBe(0);
		});

		it('allows click and keyboard events to propagate when requested', async () => {
			const handleChipClick = vi.fn();
			const handleChipKeyDown = vi.fn();
			const allowPropagation = (
				_value: string[],
				eventDetails: Combobox.Root.ChangeEventDetails,
			) => {
				eventDetails.allowPropagation();
			};
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { allowPropagation, handleChipClick, handleChipKeyDown } = $props(); </script>
        	<Combobox.Root multiple defaultValue={['apple']} onValueChange={allowPropagation}>
        		<Combobox.Input />
        		<Combobox.Chips>
        			<Combobox.Chip onclick={handleChipClick} onkeydown={handleChipKeyDown}>
        				apple
        				<Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { allowPropagation, handleChipClick, handleChipKeyDown } },
			);

			const remove = screen.getByTestId('remove');
			await user.click(remove);
			expect(handleChipClick).toHaveBeenCalledTimes(1);

			await act(async () => remove.focus());
			await user.keyboard('{Enter}');
			expect(handleChipKeyDown).toHaveBeenCalled();
		});

		it.each([{ disabled: true }, { readOnly: true }])(
			'ignores click and keyboard activation on a non-native button: %o',
			async (rootProps) => {
				const handleValueChange = vi.fn();
				await render(
					svelte`
          	<script lang="ts"> let { handleValueChange, rootProps } = $props(); </script>
          	<Combobox.Root multiple defaultValue={['apple']} onValueChange={handleValueChange} {...rootProps}>
          		<Combobox.Chips>
          			<Combobox.Chip>
          				apple
          				<Combobox.ChipRemove data-testid="remove" nativeButton={false}>
          					{#snippet render({ children, ...props })}
          						<div {...props}>
          							{@render children?.()}
          						</div>
          					{/snippet}
          				</Combobox.ChipRemove>
          			</Combobox.Chip>
          		</Combobox.Chips>
          	</Combobox.Root>
          `,
					{ props: { handleValueChange, rootProps } },
				);

				const remove = screen.getByTestId('remove');
				await act(async () => {
					remove.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
					remove.dispatchEvent(
						new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
					);
				});

				expect(handleValueChange).not.toHaveBeenCalled();
			},
		);

		it('removes a chip with Space but ignores unrelated keys', async () => {
			const handleValueChange = vi.fn();
			await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultValue={['apple', 'banana']} onValueChange={handleValueChange}>
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        			<Combobox.Chip>banana</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const remove = screen.getByTestId('remove');
			remove.focus();
			fireEvent.keyDown(remove, { key: 'ArrowDown' });
			expect(handleValueChange).not.toHaveBeenCalled();

			fireEvent.keyDown(remove, { key: ' ' });
			expect(handleValueChange).toHaveBeenCalledWith(['banana'], expect.anything());
		});

		it('keeps a different active item highlighted when removing a chip', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple defaultOpen defaultValue={['apple', 'banana']}>
        		<Combobox.Input />
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove-apple">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        			<Combobox.Chip>
        				banana
        				<Combobox.ChipRemove data-testid="remove-banana">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple option</Combobox.Item>
        						<Combobox.Item value="banana">banana option</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.hover(screen.getByRole('option', { name: 'apple option' }));
			fireEvent.click(screen.getByTestId('remove-banana'));

			expect(screen.getByRole('option', { name: 'apple option' })).toHaveAttribute(
				'data-highlighted',
			);
		});

		it('removes a filtered-out chip without clearing the visible highlight', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple defaultOpen defaultValue={['apple', 'banana']} items={['banana']}>
        		<Combobox.Input />
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove-apple">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        			<Combobox.Chip>banana</Combobox.Chip>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="banana">banana option</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.hover(screen.getByRole('option', { name: 'banana option' }));
			fireEvent.click(screen.getByTestId('remove-apple'));

			expect(screen.getByRole('option', { name: 'banana option' })).toHaveAttribute(
				'data-highlighted',
			);
		});

		it('records pointer-origin removal when clearing the highlighted item', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple defaultOpen defaultValue={['apple']}>
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple option</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			fireEvent.pointerMove(screen.getByRole('option', { name: 'apple option' }));
			await user.click(screen.getByTestId('remove'));

			expect(screen.getByRole('option', { name: 'apple option' })).not.toHaveAttribute(
				'data-highlighted',
			);
		});

		it('should handle keyboard activation', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultValue={['apple', 'banana']} onValueChange={handleValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        			<Combobox.Chip>banana</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const remove = screen.getByTestId('remove');

			await act(async () => {
				remove.focus();
			});
			await user.keyboard('{Enter}');

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(['banana']);
		});

		it('should have proper tab index', async () => {
			await render(
				svelte`
        	<Combobox.Root multiple>
        		<Combobox.Chips>
        			<Combobox.Chip>
        				apple
        				<Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
        			</Combobox.Chip>
        		</Combobox.Chips>
        	</Combobox.Root>
        `,
			);

			const remove = screen.getByTestId('remove');
			expect(remove).toHaveAttribute('tabindex', '-1');
		});
	});
});
