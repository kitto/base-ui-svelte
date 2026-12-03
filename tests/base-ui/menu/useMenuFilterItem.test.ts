// Ported from mui/base-ui packages/react/src/menu/filter-root/useMenuFilterItem.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { fireEvent, screen, waitFor } from '../../utils/index.js';
import { createRenderer, resetBrowserPointer, svelte } from '../../utils/index.js';

describe('filtered Menu items', () => {
	beforeEach(resetBrowserPointer);

	const { render } = createRenderer();

	it('keeps focus on the input when items are pressed', async () => {
		const handleItemClick = vi.fn();
		const { user } = await render(
			svelte`
      	<script lang="ts"> let { handleItemClick } = $props(); </script>
      	<Menu.FilterProvider>
      		<Menu.Root open>
      			<Menu.Portal>
      				<Menu.Positioner>
      					<Menu.Popup>
      						<Menu.Input aria-label="Filter actions" />
      						<Menu.List>
      							<Menu.Item closeOnClick={false} onclick={handleItemClick}>Rename</Menu.Item>
      							<Menu.LinkItem href="#details">Open details</Menu.LinkItem>
      							<Menu.CheckboxItem>Show details</Menu.CheckboxItem>
      							<Menu.RadioGroup>
      								<Menu.RadioItem value="date">Sort by date</Menu.RadioItem>
      							</Menu.RadioGroup>
      						</Menu.List>
      					</Menu.Popup>
      				</Menu.Positioner>
      			</Menu.Portal>
      		</Menu.Root>
      	</Menu.FilterProvider>
      `,
			{ props: { handleItemClick } },
		);

		const input = screen.getByRole('searchbox', { name: 'Filter actions' });
		await user.click(input);

		await user.click(screen.getByRole('menuitem', { name: 'Rename' }));
		expect(input).toHaveFocus();
		expect(handleItemClick).toHaveBeenCalledOnce();

		await user.click(screen.getByRole('menuitem', { name: 'Open details' }));
		expect(input).toHaveFocus();

		const checkboxItem = screen.getByRole('menuitemcheckbox', { name: 'Show details' });
		await user.click(checkboxItem);
		expect(input).toHaveFocus();
		expect(checkboxItem).toHaveAttribute('aria-checked', 'true');

		const radioItem = screen.getByRole('menuitemradio', { name: 'Sort by date' });
		await user.click(radioItem);
		expect(input).toHaveFocus();
		expect(radioItem).toHaveAttribute('aria-checked', 'true');
	});

	describe('item text resolution', () => {
		it('matches text that a descendant rendered after the item registered', async () => {
			// Svelte: the descendant's text is a prop the test updates; the item itself never re-renders.
			const { user, setProps } = await render(
				svelte`
        	<script lang="ts"> let { label } = $props(); </script>
        	<Menu.FilterProvider>
        		<Menu.Root open>
        			<Menu.Portal>
        				<Menu.Positioner>
        					<Menu.Popup>
        						<Menu.Input aria-label="Filter actions" />
        						<Menu.List>
        							<Menu.Item>
        								{label}
        							</Menu.Item>
        							<Menu.Item>Delete</Menu.Item>
        						</Menu.List>
        					</Menu.Popup>
        				</Menu.Positioner>
        			</Menu.Portal>
        		</Menu.Root>
        	</Menu.FilterProvider>
        `,
				{ props: { label: 'Loading' } },
			);

			await setProps({ label: 'Rename' });
			expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();

			await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'rename');

			await waitFor(() => {
				expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
			});
			expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
		});

		it('stops matching text that a descendant no longer renders', async () => {
			// Svelte: the descendant's text is a prop the test updates; the item itself never re-renders.
			const { user, setProps } = await render(
				svelte`
        	<script lang="ts"> let { label } = $props(); </script>
        	<Menu.FilterProvider>
        		<Menu.Root open>
        			<Menu.Portal>
        				<Menu.Positioner>
        					<Menu.Popup>
        						<Menu.Input aria-label="Filter actions" />
        						<Menu.List>
        							<Menu.Item data-testid="async-item">
        								{label}
        							</Menu.Item>
        							<Menu.Item>Delete</Menu.Item>
        						</Menu.List>
        					</Menu.Popup>
        				</Menu.Positioner>
        			</Menu.Portal>
        		</Menu.Root>
        	</Menu.FilterProvider>
        `,
				{ props: { label: 'Rename' } },
			);

			await setProps({ label: '' });
			await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'rename');

			await waitFor(() => {
				expect(screen.queryByTestId('async-item')).toBe(null);
			});
		});

		it('matches an item whose children are an array while it is filtered out', async () => {
			const { user } = await render(
				svelte`
        	<Menu.FilterProvider>
        		<Menu.Root defaultOpen>
        			<Menu.Trigger>Actions</Menu.Trigger>
        			<Menu.Portal>
        				<Menu.Positioner>
        					<Menu.Popup>
        						<Menu.Input aria-label="Filter actions" />
        						<Menu.List>
        							<Menu.Item>{'Re'}{'name'}</Menu.Item>
        							<Menu.Item>Delete</Menu.Item>
        						</Menu.List>
        					</Menu.Popup>
        				</Menu.Positioner>
        			</Menu.Portal>
        		</Menu.Root>
        	</Menu.FilterProvider>
        `,
			);

			const input = screen.getByRole('searchbox', { name: 'Filter actions' });

			// Hide it, so its DOM node goes away and only the children remain as a text source.
			await user.type(input, 'del');
			await waitFor(() => {
				expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
			});

			fireEvent.input(input, { target: { value: 'rena' } });

			await waitFor(() => {
				expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
			});
			expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
		});

		it('keeps the rendered text of a hidden item whose children render different text', async () => {
			const translations: Record<string, string> = { Rename: 'Zmień nazwę', Delete: 'Usuń' };
			// Svelte: the item renders the translation through a prop function.
			const Test = svelte`
      	<script lang="ts">
      		let { value, tick, translate } = $props();
      	</script>
      	<Menu.FilterProvider {value}>
      		<Menu.Root open>
      			<Menu.Portal>
      				<Menu.Positioner>
      					<Menu.Popup data-tick={tick}>
      						<Menu.Input aria-label="Filter actions" />
      						<Menu.List>
      							<Menu.Item>
      								{translate('Rename')}
      							</Menu.Item>
      							<Menu.Item>
      								{translate('Delete')}
      							</Menu.Item>
      						</Menu.List>
      					</Menu.Popup>
      				</Menu.Positioner>
      			</Menu.Portal>
      		</Menu.Root>
      	</Menu.FilterProvider>
      `;

			const { setProps } = await render(Test, {
				props: { value: '', tick: 0, translate: (key: string) => translations[key] },
			});

			await setProps({ value: 'usu', tick: 0 });
			expect(screen.queryByRole('menuitem', { name: 'Zmień nazwę' })).toBe(null);

			// Re-render the hidden item with the same children.
			await setProps({ value: 'usu', tick: 1 });

			await setProps({ value: 'zmie', tick: 1 });
			expect(screen.getByRole('menuitem', { name: 'Zmień nazwę' })).toBeVisible();
			expect(screen.queryByRole('menuitem', { name: 'Usuń' })).toBe(null);
		});

		// DIVERGENCE: a filtered-out item renders nothing, and a Svelte snippet's text can't be read
		// without rendering it, so the item keeps matching the text it last rendered. Pass `label` to
		// match text that changes while the item is hidden.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('matches the new children of an item that changed while it was filtered out', async () => {
			const Test = svelte`
      	<script lang="ts">
      		let { value, label, name } = $props();
      	</script>
      	<Menu.FilterProvider {value}>
      		<Menu.Root open>
      			<Menu.Portal>
      				<Menu.Positioner>
      					<Menu.Popup>
      						<Menu.Input aria-label="Filter actions" />
      						<Menu.List>
      							<Menu.Item>
      								{label}
      							</Menu.Item>
      							<Menu.Item>Delete</Menu.Item>
      						</Menu.List>
      					</Menu.Popup>
      				</Menu.Positioner>
      			</Menu.Portal>
      		</Menu.Root>
      	</Menu.FilterProvider>
      `;

			const { setProps } = await render(Test, { props: { value: '', label: 'Rename' } });

			await setProps({ value: 'del', label: 'Rename' });
			await setProps({ value: 'del', label: 'Duplicate' });
			await setProps({ value: 'dup', label: 'Duplicate' });

			expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toBeVisible();
		});

		it('matches the updated text of an item rendered through its render element', async () => {
			const Test = svelte`
      	<script lang="ts">
      		let { value, label, name } = $props();
      	</script>
      	<Menu.FilterProvider {value}>
      		<Menu.Root open>
      			<Menu.Portal>
      				<Menu.Positioner>
      					<Menu.Popup>
      						<Menu.Input aria-label="Filter actions" />
      						<Menu.List>
      							<Menu.Item>
      								{#snippet render({ children, ...props })}
      									<div {...props}>
      										{name}
      									</div>
      								{/snippet}
      							</Menu.Item>
      							<Menu.Item>Delete</Menu.Item>
      						</Menu.List>
      					</Menu.Popup>
      				</Menu.Positioner>
      			</Menu.Portal>
      		</Menu.Root>
      	</Menu.FilterProvider>
      `;

			const { setProps } = await render(Test, { props: { value: '', name: 'One' } });

			await setProps({ value: '', name: 'Two' });
			await setProps({ value: 'two', name: 'Two' });

			expect(screen.getByRole('menuitem', { name: 'Two' })).toBeVisible();
		});

		// DIVERGENCE: a filtered-out item renders nothing, and a Svelte snippet's text can't be read
		// without rendering it, so the item keeps matching the text it last rendered. Pass `label` to
		// match text that changes while the item is hidden.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('matches a render element whose text changed while the item was filtered out', async () => {
			const Test = svelte`
      	<script lang="ts">
      		let { value, label, name } = $props();
      	</script>
      	<Menu.FilterProvider {value}>
      		<Menu.Root open>
      			<Menu.Portal>
      				<Menu.Positioner>
      					<Menu.Popup>
      						<Menu.Input aria-label="Filter actions" />
      						<Menu.List>
      							<Menu.Item>
      								{#snippet render({ children, ...props })}
      									<div {...props}>
      										{name}
      									</div>
      								{/snippet}
      							</Menu.Item>
      							<Menu.Item>Delete</Menu.Item>
      						</Menu.List>
      					</Menu.Popup>
      				</Menu.Positioner>
      			</Menu.Portal>
      		</Menu.Root>
      	</Menu.FilterProvider>
      `;

			const { setProps } = await render(Test, { props: { value: 'two', name: 'One' } });
			expect(screen.queryByRole('menuitem', { name: 'One' })).toBe(null);

			await setProps({ value: 'two', name: 'Two' });

			expect(screen.getByRole('menuitem', { name: 'Two' })).toBeVisible();
		});
	});

	describe('disabled items', () => {
		let onDisabledClick = vi.fn();
		beforeEach(() => {
			onDisabledClick = vi.fn();
		});

		const DisabledItemMenu = svelte`
    	<script lang="ts">
    		let { onDisabledClick } = $props();
    	</script>
    	<Menu.FilterProvider>
    		<Menu.Root defaultOpen>
    			<Menu.Trigger>Actions</Menu.Trigger>
    			<Menu.Portal>
    				<Menu.Positioner>
    					<Menu.Popup>
    						<Menu.Input aria-label="Filter actions" />
    						<Menu.List>
    							<Menu.Item>Rename</Menu.Item>
    							<Menu.Item disabled onclick={onDisabledClick}>Archive</Menu.Item>
    							<Menu.Item>Delete</Menu.Item>
    						</Menu.List>
    					</Menu.Popup>
    				</Menu.Positioner>
    			</Menu.Portal>
    		</Menu.Root>
    	</Menu.FilterProvider>
    `;

		it('keeps a disabled item reachable with the arrow keys', async () => {
			const { user } = await render(DisabledItemMenu, { props: { onDisabledClick } });

			const input = screen.getByRole('searchbox', { name: 'Filter actions' });
			await waitFor(() => {
				expect(input).toHaveFocus();
			});

			await user.keyboard('[ArrowDown][ArrowDown]');

			// Menus keep disabled items discoverable rather than skipping them.
			expect(input).toHaveAttribute(
				'aria-activedescendant',
				screen.getByRole('menuitem', { name: 'Archive' }).id,
			);
		});

		it('does not activate a highlighted disabled item with Enter', async () => {
			const { user } = await render(DisabledItemMenu, { props: { onDisabledClick } });

			const input = screen.getByRole('searchbox', { name: 'Filter actions' });
			await waitFor(() => {
				expect(input).toHaveFocus();
			});

			await user.keyboard('[ArrowDown][ArrowDown][Enter]');

			expect(onDisabledClick).not.toHaveBeenCalled();
			expect(screen.getByRole('menu')).toBeVisible();
		});
	});
});
