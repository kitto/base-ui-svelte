// Ported from mui/base-ui packages/react/src/number-field/scrub-area/NumberFieldScrubArea.gecko.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, screen, act, isJSDOM, svelte } from '../../utils/index.js';
import { platform } from '../../../src/base/utils/platform/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async () => {
	const actual = await vi.importActual<typeof import('../../../src/base/utils/platform/index.js')>(
		'../../../src/base/utils/platform/index.js',
	);

	return {
		...actual,
		platform: {
			...actual.platform,
			engine: { ...actual.platform.engine, gecko: true },
		},
	};
});

// Scrubbing relies on real pointer movement, which only the Chromium/Firefox runners provide.
describe.skipIf(isJSDOM || platform.engine.webkit)('<NumberField.ScrubArea /> on Gecko', () => {
	const { render, clock } = createRenderer();

	clock.withFakeTimers();

	it('delays releasing the pointer lock so soft clicks are not swallowed', async () => {
		const onValueCommitted = vi.fn();

		await render(
			svelte`
					<script lang="ts">let { onValueCommitted } = $props();</script>
					<NumberField.Root defaultValue={0} data-testid="root" {onValueCommitted}>
						<NumberField.Input />
						<NumberField.ScrubArea data-testid="scrub-area">
							<NumberField.ScrubAreaCursor />
						</NumberField.ScrubArea>
					</NumberField.Root>
			`,
			{ props: { onValueCommitted } },
		);

		const scrubArea = screen.getByTestId('scrub-area');
		const root = screen.getByTestId('root');
		const box = scrubArea.getBoundingClientRect();

		await act(async () => {
			scrubArea.dispatchEvent(
				new PointerEvent('pointerdown', {
					bubbles: true,
					clientX: box.left + box.width / 2,
					clientY: box.top + box.height / 2,
				}),
			);
			scrubArea.dispatchEvent(
				new PointerEvent('pointermove', { bubbles: true, movementX: 10, movementY: 0 }),
			);
		});

		expect(screen.getByRole('textbox')).toHaveValue('10');

		await act(async () => {
			window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
		});

		// Firefox needs the pointer lock to outlive the release, so the scrub is still open here.
		expect(onValueCommitted).not.toHaveBeenCalled();
		expect(root).toHaveAttribute('data-scrubbing');

		await act(async () => {
			await clock.tick(20);
		});

		expect(onValueCommitted.mock.calls.length).toBe(1);
		expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
		expect(root).not.toHaveAttribute('data-scrubbing');
	});
});
