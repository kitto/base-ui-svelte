// Ported from mui/base-ui packages/react/src/select/store.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { Select } from '../../../src/index.js';
import type { SelectStore } from '../../../src/base/react/select/store.js';
import StoreProbe from './fixtures/StoreProbe.svelte';
import CommandProbe from './fixtures/CommandProbe.svelte';
import {
	createRenderer,
	screen,
	svelte,
} from '../../utils/index.js';

describe('select store synchronization', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	const SynchronizationFixture = svelte`
		<script lang="ts">let { id, modal, disabled, storeRef, StoreProbe } = $props();</script>
		<Select.Root id={id} modal={modal} disabled={disabled}>
			<StoreProbe storeRef={storeRef} />
			<Select.Trigger />
		</Select.Root>
	`;

	it('publishes synchronized values in a single store transaction', async () => {
		const storeRef: { current: SelectStore | null } = { current: null };
		const { setProps } = await render(
			svelte`
					<script lang="ts">let { storeRef, StoreProbe, SynchronizationFixture, id, modal, disabled } = $props();</script>
					<SynchronizationFixture {id} {modal} {disabled} {storeRef} {StoreProbe} />
			`, { props: { storeRef, StoreProbe, SynchronizationFixture, id: 'first', modal: true, disabled: false } },
		);

		const store = storeRef.current!;
		const snapshots: Array<{ id: string | undefined; modal: boolean; disabled: boolean }> = [];
		const unsubscribe = store.subscribe((state) => {
			snapshots.push({ id: state.id, modal: state.modal, disabled: state.disabled });
		});

		try {
			await setProps({ id: 'second', modal: false, disabled: true });
		} finally {
			unsubscribe();
		}

		expect(snapshots.some((snapshot) => snapshot.id === 'second' && snapshot.modal)).toBe(false);
		expect(snapshots.some((snapshot) => snapshot.id === 'first' && !snapshot.modal)).toBe(false);
		expect(snapshots.some((snapshot) => snapshot.id === 'second' && !snapshot.disabled)).toBe(
			false,
		);
		expect(snapshots.some((snapshot) => snapshot.id === 'first' && snapshot.disabled)).toBe(false);
		expect(snapshots).toContainEqual({ id: 'second', modal: false, disabled: true });
	});

	it('provides setOpen to a descendant ref callback on the first commit', async () => {
		const handleOpenChange = vi.fn();
		const probe = { invoked: false };

		await render(
			svelte`
					<script lang="ts">let { handleOpenChange, CommandProbe, probe } = $props();</script>
					<Select.Root onOpenChange={handleOpenChange}>
						<CommandProbe {probe} />
						<Select.Trigger />
						<Select.Portal>
							<Select.Positioner>
								<Select.Popup>
									<Select.Item value="alpha">alpha</Select.Item>
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
			`, { props: { handleOpenChange, CommandProbe, probe } },
		);

		expect(probe.invoked).toBe(true);
		expect(handleOpenChange).toHaveBeenCalled();
		expect(handleOpenChange.mock.calls[0][0]).toBe(true);
	});

	// DIVERGENCE: React runs descendant ref callbacks before the root's layout effect synchronizes
	// `disabled` into the store, so the item still commits the click. Svelte runs the root's
	// pre-update synchronization before descendant attachments, so the item already sees
	// `disabled` and ignores the click.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('synchronizes an updated disabled prop after descendant ref callbacks', async () => {
		const handleValueChange = vi.fn();
		// Svelte: React re-runs the inline ref callback on every render. The attachment below
		// re-runs when `disabled` changes, which is the update the test drives.
		const flags = { clickOnUpdate: false, clicked: false };

		const Fixture = svelte`
			<script lang="ts">let { disabled, handleValueChange, flags } = $props();</script>
			<Select.Root defaultOpen disabled={disabled} onValueChange={handleValueChange}>
				<Select.Trigger />
				<Select.Portal>
					<Select.Positioner>
						<Select.Popup>
							<Select.Item
								data-testid="item"
								value="alpha"
								{@attach (element) => {
									void disabled;
									if (element && flags.clickOnUpdate && !flags.clicked) {
										flags.clicked = true;
										element.click();
									}
								}}
							>
								alpha
							</Select.Item>
						</Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
		`;

		const { setProps, user } = await render(Fixture, {
			props: { disabled: false, handleValueChange, flags },
		});
		await user.hover(screen.getByTestId('item'));

		flags.clickOnUpdate = true;
		await setProps({ disabled: true });

		// The root synchronizes its props in a layout effect, after descendant ref callbacks run.
		// The item receives the new state in the follow-up render.
		expect(flags.clicked).toBe(true);
		expect(handleValueChange).toHaveBeenCalledTimes(1);
		expect(handleValueChange.mock.calls[0][0]).toBe('alpha');
		expect(screen.getByRole('combobox')).toBeDisabled();
	});
});


