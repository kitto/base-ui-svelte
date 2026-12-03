// Ported from mui/base-ui packages/react/src/number-field/scrub-area-cursor/NumberFieldScrubAreaCursor.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, vi, it, describe } from 'vitest';
import { NumberField } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, act, svelte } from '../../utils/index.js';
import { platform } from '../../../src/base/utils/platform/index.js';

const isWebKit = platform.engine.webkit;

// This component doesn't render on WebKit.
describe.skipIf(isWebKit)('<NumberField.ScrubAreaCursor />', () => {
	const { render } = createRenderer();

	describeConformance(NumberField.ScrubAreaCursor, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				import TestScrubAreaContext from './fixtures/TestScrubAreaContext.svelte';
				let { Part, partProps, ref = $bindable() } = $props();
				// Base UI's defaultScrubAreaContext.
				const defaultScrubAreaContext = {
					isScrubbing: true,
					isTouchInput: false,
					isPointerLockDenied: false,
					scrubAreaCursorRef: { current: null },
				};
			</script>
			<NumberField.Root>
				<NumberField.ScrubArea>
					<TestScrubAreaContext value={defaultScrubAreaContext}>
						<Part {...partProps} bind:ref />
					</TestScrubAreaContext>
				</NumberField.ScrubArea>
			</NumberField.Root>
		`,
	}));

	it('has presentation role', async () => {
		await render(
			svelte`
					<NumberField.Root>
						<NumberField.ScrubArea />
					</NumberField.Root>
			`,
		);
		expect(screen.queryByRole('presentation')).not.toBe(null);
	});

	it('throws a descriptive error when rendered outside <NumberField.ScrubArea>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
							<NumberField.Root>
								<NumberField.ScrubAreaCursor />
							</NumberField.Root>
					`,
				),
			).rejects.toThrow(
				'Base UI: NumberFieldScrubAreaContext is missing. NumberFieldScrubArea parts must be placed within <NumberField.ScrubArea>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('renders when using mouse input', async () => {
		const originalRequestPointerLock = Element.prototype.requestPointerLock;

		try {
			Element.prototype.requestPointerLock = vi.fn().mockResolvedValue(undefined);

			const { user } = await render(
				svelte`
						<NumberField.Root>
							<NumberField.Input />
							<NumberField.ScrubArea data-testid="scrub-area">
								<NumberField.ScrubAreaCursor data-testid="scrub-area-cursor" />
							</NumberField.ScrubArea>
						</NumberField.Root>
				`,
			);

			const scrubArea = screen.getByTestId('scrub-area');

			await act(async () => {
				await user.pointer({ target: scrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
				await new Promise((resolve) => {
					setTimeout(resolve, 25);
				});
			});

			expect(screen.queryByTestId('scrub-area-cursor')).not.toBe(null);
		} finally {
			Element.prototype.requestPointerLock = originalRequestPointerLock;
		}
	});

	it('only renders a cursor for the active scrub area', async () => {
		const originalRequestPointerLock = Element.prototype.requestPointerLock;

		try {
			Element.prototype.requestPointerLock = vi.fn().mockResolvedValue(undefined);

			const { user } = await render(
				svelte`
						<NumberField.Root>
							<NumberField.Input />
							<NumberField.ScrubArea data-testid="scrub-area-1">
								<NumberField.ScrubAreaCursor data-testid="scrub-area-cursor" />
							</NumberField.ScrubArea>
							<NumberField.ScrubArea data-testid="scrub-area-2">
								<NumberField.ScrubAreaCursor data-testid="scrub-area-cursor" />
							</NumberField.ScrubArea>
						</NumberField.Root>
				`,
			);

			const firstScrubArea = screen.getByTestId('scrub-area-1');

			await act(async () => {
				await user.pointer({ target: firstScrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
				await new Promise((resolve) => {
					setTimeout(resolve, 25);
				});
			});

			expect(screen.queryAllByTestId('scrub-area-cursor')).toHaveLength(1);
		} finally {
			Element.prototype.requestPointerLock = originalRequestPointerLock;
		}
	});

	it('does not render when using touch input', async () => {
		const { user } = await render(
			svelte`
					<NumberField.Root>
						<NumberField.ScrubArea>
							<NumberField.ScrubAreaCursor data-testid="scrub-area-cursor" />
						</NumberField.ScrubArea>
					</NumberField.Root>
			`,
		);

		const scrubArea = screen.getByRole('presentation');

		await act(async () => {
			await user.pointer({ target: scrubArea, keys: '[TouchA>]', pointerName: 'touch' });
			await new Promise((resolve) => {
				setTimeout(resolve, 25);
			});
		});

		expect(screen.queryByTestId('scrub-area-cursor')).toBe(null);
	});

	it('handles pointer lock denial through requestPointerLock API', async () => {
		const originalRequestPointerLock = Element.prototype.requestPointerLock;

		try {
			const requestLockStub = vi.fn(() => {
				throw new Error('User denied pointer lock');
			});
			Element.prototype.requestPointerLock =
				requestLockStub as typeof Element.prototype.requestPointerLock;

			const { user } = await render(
				svelte`
						<NumberField.Root>
							<NumberField.ScrubArea>
								<NumberField.ScrubAreaCursor data-testid="scrub-area-cursor" />
							</NumberField.ScrubArea>
						</NumberField.Root>
				`,
			);

			const scrubArea = screen.getByRole('presentation');

			await act(async () => {
				await user.pointer({ target: scrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
				await new Promise((resolve) => {
					setTimeout(resolve, 25);
				});
			});

			expect(screen.queryByTestId('scrub-area-cursor')).toBe(null);
			expect(requestLockStub).toHaveBeenCalled();
		} finally {
			Element.prototype.requestPointerLock = originalRequestPointerLock;
		}
	});

	it('does not render after a quick tap when pointer lock resolves later', async () => {
		const originalRequestPointerLock = Element.prototype.requestPointerLock;

		try {
			// Simulate pointer lock resolving after the user already released the pointer (tap)
			Element.prototype.requestPointerLock = vi.fn().mockReturnValue(
				new Promise((resolve) => {
					setTimeout(resolve, 30);
				}),
			);

			const { user } = await render(
				svelte`
						<NumberField.Root>
							<NumberField.Input />
							<NumberField.ScrubArea data-testid="scrub-area">
								<NumberField.ScrubAreaCursor data-testid="scrub-area-cursor" />
							</NumberField.ScrubArea>
						</NumberField.Root>
				`,
			);

			const scrubArea = screen.getByTestId('scrub-area');

			await act(async () => {
				// Quick press and release (tap)
				await user.pointer({ target: scrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
				await user.pointer({ target: scrubArea, keys: '[/MouseLeft]', pointerName: 'mouse' });
				window.dispatchEvent(new Event('pointerup'));
				// Wait longer than the delayed pointer lock resolution
				await new Promise((resolve) => {
					setTimeout(resolve, 50);
				});
			});

			// After a tap, the scrub cursor should not remain rendered
			expect(screen.queryByTestId('scrub-area-cursor')).toBe(null);
		} finally {
			Element.prototype.requestPointerLock = originalRequestPointerLock;
		}
	});
});
