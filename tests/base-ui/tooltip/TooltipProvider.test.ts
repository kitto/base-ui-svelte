// Ported from mui/base-ui packages/react/src/tooltip/provider/TooltipProvider.test.tsx @ v1.9.0
import { expect, describe, beforeEach, it } from 'vitest';
import { OPEN_DELAY } from '../../../src/base/react/tooltip/utils/constants.js';
import {
	createRenderer,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	resetBrowserPointer,
	screen,
	svelte,
} from '../../utils/index.js';
import KeyedTriggerTooltips from './fixtures/KeyedTriggerTooltips.svelte';

const SingleTooltip = svelte`
	<script lang="ts">let { delay, closeDelay, triggerDelay } = $props();</script>
	<Tooltip.Provider {delay} {closeDelay}>
		<Tooltip.Root>
			<Tooltip.Trigger delay={triggerDelay} />
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup>Content</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</Tooltip.Provider>
`;

describe('<Tooltip.Provider />', () => {
	// These tests drive hover with synthetic events, so a real pointer left resting on a trigger by
	// an earlier test would open a tooltip the fake clock never accounts for.
	beforeEach(resetBrowserPointer);

	const { render, clock } = createRenderer();

	// `advanceReactClock`
	async function tick(ms: number) {
		await flushMicrotasks();
		await clock.tick(ms);
	}

	describe('prop: delay', () => {
		clock.withFakeTimers();

		it('waits for the delay before showing the tooltip', async () => {
			await render(SingleTooltip, { props: { delay: 10_000 } });

			const trigger = screen.getByRole('button');

			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);

			await flushMicrotasks();

			expect(screen.queryByText('Content')).toBe(null);

			await tick(1_000);

			expect(screen.queryByText('Content')).toBe(null);

			await tick(9_000);

			expect(screen.queryByText('Content')).not.toBe(null);
		});

		it('respects delay=0', async () => {
			await render(SingleTooltip, { props: { delay: 0 } });

			const trigger = screen.getByRole('button');

			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);

			await flushMicrotasks();

			await tick(0);

			expect(screen.queryByText('Content')).not.toBe(null);
		});

		it('respects trigger delay prop over provider delay prop', async () => {
			await render(SingleTooltip, { props: { delay: 10, triggerDelay: 100 } });

			const trigger = screen.getByRole('button');

			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);

			await flushMicrotasks();

			expect(screen.queryByText('Content')).toBe(null);

			await tick(99);

			expect(screen.queryByText('Content')).toBe(null);

			await tick(1);

			expect(screen.queryByText('Content')).not.toBe(null);
		});
	});

	describe('prop: closeDelay', () => {
		clock.withFakeTimers();

		it('waits for the closeDelay before hiding the tooltip', async () => {
			await render(SingleTooltip, { props: { closeDelay: 400 } });

			const trigger = screen.getByRole('button');

			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);

			await flushMicrotasks();

			await tick(OPEN_DELAY);

			expect(screen.queryByText('Content')).not.toBe(null);

			fireEvent.mouseLeave(trigger);

			await flushMicrotasks();

			await tick(300);

			expect(screen.queryByText('Content')).not.toBe(null);

			await tick(300);

			expect(screen.queryByText('Content')).toBe(null);
		});

		it('uses the latest closeDelay after the prop updates', async () => {
			const { setProps } = await render(SingleTooltip, {
				props: { closeDelay: 400 },
			});

			const trigger = screen.getByRole('button');

			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);

			await flushMicrotasks();

			await tick(OPEN_DELAY);

			expect(screen.queryByText('Content')).not.toBe(null);

			await setProps({ closeDelay: 1000 });

			fireEvent.mouseLeave(trigger);

			await flushMicrotasks();

			await tick(999);

			expect(screen.queryByText('Content')).not.toBe(null);

			await tick(1);

			expect(screen.queryByText('Content')).toBe(null);
		});
	});

	describe('prop: timeout', () => {
		clock.withFakeTimers();

		const TwoTooltips = svelte`
			<script lang="ts">let { timeout, providerDelay = 100, triggerDelay } = $props();</script>
			<Tooltip.Provider delay={providerDelay} {timeout}>
				{#each ['One', 'Two'] as name (name)}
					<Tooltip.Root>
						<Tooltip.Trigger delay={triggerDelay}>{name}</Tooltip.Trigger>
						<Tooltip.Portal>
							<Tooltip.Positioner>
								<Tooltip.Popup>Content {name}</Tooltip.Popup>
							</Tooltip.Positioner>
						</Tooltip.Portal>
					</Tooltip.Root>
				{/each}
			</Tooltip.Provider>
		`;

		it('opens an adjacent tooltip instantly while the group is active', async () => {
			await render(TwoTooltips, { props: { timeout: 400 } });

			const first = screen.getByRole('button', { name: 'One' });
			const second = screen.getByRole('button', { name: 'Two' });

			fireEvent.mouseEnter(first);
			fireEvent.mouseMove(first);
			await flushMicrotasks();
			await tick(100);

			expect(screen.queryByText('Content One')).not.toBe(null);

			fireEvent.mouseLeave(first);
			fireEvent.mouseEnter(second);
			fireEvent.mouseMove(second);
			await flushMicrotasks();
			await tick(0);

			expect(screen.queryByText('Content Two')).not.toBe(null);
			expect(screen.queryByText('Content One')).toBe(null);
		});

		it('respects a trigger delay over delay=0 outside the instant phase', async () => {
			await render(TwoTooltips, {
				props: { timeout: 400, providerDelay: 0, triggerDelay: 100 },
			});

			const first = screen.getByRole('button', { name: 'One' });
			const second = screen.getByRole('button', { name: 'Two' });

			fireEvent.mouseEnter(first);
			fireEvent.mouseMove(first);
			await flushMicrotasks();

			await tick(99);
			expect(screen.queryByText('Content One')).toBe(null);

			await tick(1);
			expect(screen.queryByText('Content One')).not.toBe(null);

			fireEvent.mouseLeave(first);
			fireEvent.mouseEnter(second);
			fireEvent.mouseMove(second);
			await flushMicrotasks();
			await tick(0);

			expect(screen.queryByText('Content Two')).not.toBe(null);
			expect(screen.queryByText('Content One')).toBe(null);

			fireEvent.mouseLeave(second);
			await flushMicrotasks();
			await tick(400);

			fireEvent.mouseEnter(first);
			fireEvent.mouseMove(first);
			await flushMicrotasks();

			await tick(99);
			expect(screen.queryByText('Content One')).toBe(null);

			await tick(1);
			expect(screen.queryByText('Content One')).not.toBe(null);
		});

		it('requires the full delay again once the timeout elapses', async () => {
			await render(TwoTooltips, { props: { timeout: 400 } });

			const first = screen.getByRole('button', { name: 'One' });
			const second = screen.getByRole('button', { name: 'Two' });

			fireEvent.mouseEnter(first);
			fireEvent.mouseMove(first);
			await flushMicrotasks();
			await tick(100);

			expect(screen.queryByText('Content One')).not.toBe(null);

			fireEvent.mouseLeave(first);
			await flushMicrotasks();
			await tick(400);

			fireEvent.mouseEnter(second);
			fireEvent.mouseMove(second);
			await flushMicrotasks();

			expect(screen.queryByText('Content Two')).toBe(null);

			await tick(100);

			expect(screen.queryByText('Content Two')).not.toBe(null);
		});
	});

	// Svelte-only: a keyed Trigger replaced through an outro registers with the delay group before
	// the outgoing one is torn down; the outgoing cleanup must leave the group active. Chromium
	// only: jsdom has no `element.animate`, which Svelte's transitions run on.
	it.skipIf(isJSDOM)(
		'keeps the group active when an open tooltip trigger is replaced',
		async () => {
			const view = await render(KeyedTriggerTooltips);
			expect(await screen.findByText('Content A')).not.toBe(null);

			await view.rerender({ phase: 1 });
			await new Promise((resolve) => setTimeout(resolve, 250));
			expect(screen.queryByText('A 0')).toBe(null);

			const trigger = screen.getByRole('button', { name: 'B' });
			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);
			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(screen.queryByText('Content B')).not.toBe(null);
		},
	);
});
