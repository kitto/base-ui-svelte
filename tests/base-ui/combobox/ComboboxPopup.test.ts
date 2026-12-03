// Ported from mui/base-ui packages/react/src/combobox/popup/ComboboxPopup.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Combobox.Popup />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Popup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner><Part {...partProps} bind:ref /></Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`,
	}));

	it('exposes open state via data attributes mapping', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup" />
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const popup = await screen.findByTestId('popup');
		expect(popup).toHaveAttribute('data-open');
	});

	it('sets role to presentation when input renders outside the popup', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen items={['Apple']}>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup" />
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const popup = await screen.findByTestId('popup');
		await waitFor(() => {
			expect(popup).toHaveAttribute('role', 'presentation');
		});
	});

	it('sets role to dialog when input renders inside the popup', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen items={['Apple']}>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup">
							<Combobox.Input />
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const popup = await screen.findByTestId('popup');
		await waitFor(() => {
			expect(popup).toHaveAttribute('role', 'dialog');
		});
	});

	it('focuses the popup instead of its input when opened by touch', async () => {
		await render(svelte`
			<Combobox.Root>
				<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup">
							<Combobox.Input data-testid="input" />
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const trigger = screen.getByTestId('trigger');
		fireEvent.pointerDown(trigger, { pointerType: 'touch' });
		fireEvent.mouseDown(trigger);

		await waitFor(() => {
			expect(screen.getByTestId('popup')).toHaveFocus();
		});
		expect(screen.getByTestId('input')).not.toHaveFocus();
	});

	it('honors initialFocus={false}', async () => {
		await render(svelte`
			<Combobox.Root>
				<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup initialFocus={false}>
							<Combobox.Input data-testid="input" />
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const trigger = screen.getByTestId('trigger');
		trigger.focus();
		fireEvent.click(trigger);

		await screen.findByTestId('input');
		expect(trigger).toHaveFocus();
	});

	it('returns focus to an explicitly provided element when the popup closes', async () => {
		const { user } = await render(svelte`
			<script lang="ts">
				const finalFocusRef = { current: null as HTMLButtonElement | null };
			</script>
			<div>
				<button type="button" {@attach (node) => { finalFocusRef.current = node; }}>
					final focus
				</button>
				<Combobox.Root defaultOpen>
					<Combobox.Input />
					<Combobox.Portal>
						<Combobox.Positioner>
							<Combobox.Popup finalFocus={finalFocusRef}>
								<Combobox.List>
									<Combobox.Item value="a">a</Combobox.Item>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>
			</div>
		`);
		await user.keyboard('{Escape}');

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'final focus' })).toHaveFocus();
		});
	});
});
