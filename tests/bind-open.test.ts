// Svelte-only: `bind:open` on every Root that takes `open` (DIVERGENCES.md, "bind:open").
import { describe, expect, it } from 'vitest';
import { createRenderer, flushMicrotasks, screen, svelte } from './utils/index.js';

const cases = [
	[
		'Collapsible',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<Collapsible.Root bind:open>
				<Collapsible.Trigger>Toggle</Collapsible.Trigger>
				<Collapsible.Panel>Panel</Collapsible.Panel>
			</Collapsible.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
	[
		'Dialog',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<Dialog.Root bind:open>
				<Dialog.Trigger>Toggle</Dialog.Trigger>
				<Dialog.Portal><Dialog.Popup data-testid="popup">Popup</Dialog.Popup></Dialog.Portal>
			</Dialog.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
	[
		'AlertDialog',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<AlertDialog.Root bind:open>
				<AlertDialog.Trigger>Toggle</AlertDialog.Trigger>
				<AlertDialog.Portal><AlertDialog.Popup data-testid="popup">Popup</AlertDialog.Popup></AlertDialog.Portal>
			</AlertDialog.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
	[
		'Popover',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<Popover.Root bind:open>
				<Popover.Trigger>Toggle</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner><Popover.Popup data-testid="popup">Popup</Popover.Popup></Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
	[
		'Menu',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<Menu.Root bind:open>
				<Menu.Trigger>Toggle</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup data-testid="popup"><Menu.Item>Item</Menu.Item></Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
	[
		'Select',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<Select.Root bind:open>
				<Select.Trigger>Toggle</Select.Trigger>
				<Select.Portal>
					<Select.Positioner>
						<Select.Popup data-testid="popup">
							<Select.Item value="a"><Select.ItemText>a</Select.ItemText></Select.Item>
						</Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
	[
		'Combobox',
		svelte`
			<script lang="ts">let open = $state(false);</script>
			<Combobox.Root bind:open items={['a']}>
				<Combobox.Input />
				<Combobox.Trigger>Toggle</Combobox.Trigger>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup">
							<Combobox.List>
								{#snippet item(item: string)}<Combobox.Item value={item}>{item}</Combobox.Item>{/snippet}
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
			<output>{open}</output>
			<button type="button" onclick={() => (open = false)}>Close</button>
		`,
	],
] as const;

describe('bind:open', () => {
	const { render } = createRenderer();

	it.each(cases)(
		'%s writes a trigger click back and follows the bound value',
		async (_name, App) => {
			const { user } = await render(App);
			const output = screen.getByRole('status');
			expect(output).toHaveTextContent('false');

			await user.click(screen.getByText('Toggle'));
			await flushMicrotasks();
			expect(output).toHaveTextContent('true');

			// A modal popup makes the page outside it inert, so the bound value is set directly.
			screen.getByText('Close').click();
			await flushMicrotasks();
			expect(output).toHaveTextContent('false');
		},
	);
});
