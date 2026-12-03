// Ported from mui/base-ui packages/react/src/combobox/positioner/ComboboxPositioner.test.tsx @ v1.9.0
// React's `createRoot().render()` outside `act` becomes Svelte's `mount()` without a flush, and the
// `useEffect` re-render becomes an effect that replaces the controlled `value` array.
import { expect, vi, describe, it } from 'vitest';
import { mount, unmount } from 'svelte';
import { Combobox } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	positionerConformanceTests,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Combobox.Positioner />', () => {
	const { render } = createRenderer();

	it('should not lock body scroll when controlled value={[]} triggers a re-render', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const container = document.createElement('div');
		document.body.appendChild(container);
		document.body.removeAttribute('style');
		document.documentElement.removeAttribute('style');

		const Test = svelte`
			<script lang="ts">
				let renders = $state(0);
				$effect(() => {
					renders = 1;
				});
				const value = $derived(renders >= 0 ? [] : []);
			</script>
			<Combobox.Root multiple {value}>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner />
				</Combobox.Portal>
			</Combobox.Root>
		`;

		const instance = mount(Test, { target: container });

		// Wait for mount + effect re-render + setTimeout(0) in ScrollLocker.acquire
		await new Promise((resolve) => {
			setTimeout(resolve, 500);
		});

		const bodyOverflowX = document.body.style.overflowX;
		const bodyOverflowY = document.body.style.overflowY;
		const htmlOverflowX = document.documentElement.style.overflowX;
		const htmlOverflowY = document.documentElement.style.overflowY;

		unmount(instance);
		container.remove();
		document.body.removeAttribute('style');
		document.documentElement.removeAttribute('style');
		consoleSpy.mockRestore();

		expect(bodyOverflowX).not.toBe('hidden');
		expect(bodyOverflowY).not.toBe('hidden');
		expect(htmlOverflowX).not.toBe('hidden');
		expect(htmlOverflowY).not.toBe('hidden');
	});

	describeConformance(Combobox.Positioner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root open>
				<Combobox.Portal><Part {...partProps} bind:ref /></Combobox.Portal>
			</Combobox.Root>
		`,
	}));

	positionerConformanceTests({
		render,
		createComponent: svelte`
			<script lang="ts">let { root, trigger, positioner, popup } = $props();</script>
			<Combobox.Root {...root}>
				<Combobox.Input {...trigger} />
				<Combobox.Portal>
					<Combobox.Positioner {...positioner}>
						<Combobox.Popup {...popup}>Popup</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`,
	});

	// https://github.com/mui/base-ui/issues/5118
	it.skipIf(isJSDOM)(
		'keeps the popup on the preferred side when its capped height fits below tall content',
		async () => {
			const items = Array.from({ length: 40 }, (_, index) => `item-${index}`);

			await render(
				// Anchor fixed near the bottom of the viewport: less room below than above,
				// but still more than the List's capped height.
				svelte`
					<script lang="ts">let { items } = $props();</script>
					<div style="position: fixed; bottom: 120px; left: 100px">
						<Combobox.Root open {items}>
							<Combobox.Input />
							<Combobox.Portal>
								<Combobox.Positioner data-testid="positioner" side="bottom" sideOffset={0}>
									<Combobox.Popup>
										<Combobox.List style="max-height: min(80px, var(--available-height)); overflow-y: auto">
											{#snippet item(item: string)}
												<Combobox.Item value={item} style="height: 30px">{item}</Combobox.Item>
											{/snippet}
										</Combobox.List>
									</Combobox.Popup>
								</Combobox.Positioner>
							</Combobox.Portal>
						</Combobox.Root>
					</div>
				`,
				{ props: { items } },
			);

			// The 40-item list (~1200px) overflows the room below the anchor, but the List is
			// capped to 80px which fits. The `--available-height` var must be seeded before
			// `size()` runs, otherwise `min(80px, var(--available-height))` is invalid on the
			// first `flip()` pass, the list is measured at full height, and the popup flips up.
			await waitFor(() => {
				expect(screen.getByTestId('positioner')).toHaveAttribute('data-side', 'bottom');
			});
		},
	);

	describe.skipIf(isJSDOM)('default anchor', () => {
		it('uses the input when input group is absent', async () => {
			const inputWidth = 120;
			const triggerWidth = 240;
			const probe = { anchorWidth: 0, input: null as HTMLInputElement | null };

			await render(
				svelte`
					<script lang="ts">let { probe, inputWidth, triggerWidth } = $props();</script>
					<Combobox.Root open>
						<Combobox.Input bind:ref={() => probe.input, (element) => (probe.input = element)} style="width: {inputWidth}px" />
						<Combobox.Trigger style="width: {triggerWidth}px">Open</Combobox.Trigger>
						<Combobox.Portal>
							<Combobox.Positioner
								sideOffset={(data) => {
									probe.anchorWidth = data.anchor.width;
									return 0;
								}}
							>
								<Combobox.Popup>
									<Combobox.List>
										<Combobox.Item value="One">One</Combobox.Item>
									</Combobox.List>
								</Combobox.Popup>
							</Combobox.Positioner>
						</Combobox.Portal>
					</Combobox.Root>
				`,
				{ props: { probe, inputWidth, triggerWidth } },
			);

			await waitFor(() => {
				expect(probe.anchorWidth).toBeCloseTo(probe.input!.getBoundingClientRect().width, 0);
			});
			expect(probe.anchorWidth).not.toBeCloseTo(triggerWidth, 0);
		});

		it('uses the input group when present', async () => {
			const inputGroupWidth = 240;
			const inputWidth = 120;
			const probe = { anchorWidth: 0 };

			await render(
				svelte`
					<script lang="ts">let { probe, inputGroupWidth, inputWidth } = $props();</script>
					<Combobox.Root open>
						<Combobox.InputGroup style="width: {inputGroupWidth}px">
							<Combobox.Input style="width: {inputWidth}px" />
							<Combobox.Trigger>Open</Combobox.Trigger>
						</Combobox.InputGroup>
						<Combobox.Portal>
							<Combobox.Positioner
								sideOffset={(data) => {
									probe.anchorWidth = data.anchor.width;
									return 0;
								}}
							>
								<Combobox.Popup>
									<Combobox.List>
										<Combobox.Item value="One">One</Combobox.Item>
									</Combobox.List>
								</Combobox.Popup>
							</Combobox.Positioner>
						</Combobox.Portal>
					</Combobox.Root>
				`,
				{ props: { probe, inputGroupWidth, inputWidth } },
			);

			await waitFor(() => {
				expect(probe.anchorWidth).toBeCloseTo(inputGroupWidth, 0);
			});
		});
	});
});
