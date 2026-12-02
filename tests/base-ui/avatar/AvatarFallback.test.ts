// Ported from mui/base-ui packages/react/src/avatar/fallback/AvatarFallback.test.tsx @ v1.9.0
import type { Mock } from 'vitest';
import { vi, expect, describe, beforeEach, afterEach, it } from 'vitest';
import { Avatar } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';
import { useImageLoadingStatus } from '../../../src/base/react/avatar/image/useImageLoadingStatus.svelte.js';
import type { ImageLoadingStatus } from '../../../src/avatar/types.js';

vi.mock('../../../src/base/react/avatar/image/useImageLoadingStatus.svelte.js');

// Svelte: the hook takes a `src` getter and returns `{ value, set }` in place of a state tuple.
function mockLoadingStatus(getStatus: (src: string | undefined) => ImageLoadingStatus) {
	(useImageLoadingStatus as Mock).mockImplementation((getSrc: () => string | undefined) => ({
		get value() {
			return getStatus(getSrc() ?? undefined);
		},
		set() {},
	}));
}

describe('<Avatar.Fallback />', () => {
	const { render } = createRenderer();

	beforeEach(() => {
		// The global `vi.resetAllMocks()` teardown clears the implementation, and the component
		// reads the hook's return value, so every test needs a stub in place.
		mockLoadingStatus(() => 'idle');
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describeConformance(Avatar.Fallback, () => ({
		render,
		refInstanceof: window.HTMLSpanElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Avatar.Root><Part {...partProps} bind:ref /></Avatar.Root>
		`,
	}));

	it.skipIf(!isJSDOM)('should not render the children if the image loaded', async () => {
		mockLoadingStatus(() => 'loaded');

		await render(svelte`
			<Avatar.Root>
				<Avatar.Image />
				<Avatar.Fallback data-testid="fallback" />
			</Avatar.Root>
		`);

		await waitFor(() => {
			expect(screen.queryByTestId('fallback')).toBe(null);
		});
	});

	it.skipIf(!isJSDOM)('should render the fallback if the image fails to load', async () => {
		mockLoadingStatus(() => 'error');

		await render(svelte`
			<Avatar.Root>
				<Avatar.Image />
				<Avatar.Fallback>AC</Avatar.Fallback>
			</Avatar.Root>
		`);

		await waitFor(() => {
			expect(screen.queryByText('AC')).not.toBe(null);
		});
	});

	it.skipIf(!isJSDOM)('shows the fallback when a loaded image is unmounted', async () => {
		mockLoadingStatus(() => 'loaded');

		const { user } = await render(svelte`
			<script lang="ts">let showImage = $state(true);</script>
			<div>
				<button onclick={() => (showImage = false)}>Hide image</button>
				<Avatar.Root>
					{#if showImage}<Avatar.Image data-testid="image" src="avatar.png" />{/if}
					<Avatar.Fallback data-testid="fallback">AC</Avatar.Fallback>
				</Avatar.Root>
			</div>
		`);

		await waitFor(() => {
			expect(screen.queryByTestId('fallback')).toBe(null);
		});
		expect(screen.getByTestId('image')).not.toBe(null);

		await user.click(screen.getByText('Hide image'));

		await waitFor(() => {
			expect(screen.getByTestId('fallback')).not.toBe(null);
		});
		expect(screen.queryByTestId('image')).toBe(null);
	});

	describe.skipIf(!isJSDOM)('prop: delay', () => {
		const { clock, render: renderFakeTimers } = createRenderer();

		clock.withFakeTimers();

		const Test = svelte`
			<script lang="ts">let { delay } = $props();</script>
			<Avatar.Root>
				<Avatar.Image />
				<Avatar.Fallback {delay}>AC</Avatar.Fallback>
			</Avatar.Root>
		`;

		it('shows the fallback when the delay has elapsed', async () => {
			await renderFakeTimers(svelte`
				<Avatar.Root>
					<Avatar.Image />
					<Avatar.Fallback delay={100}>AC</Avatar.Fallback>
				</Avatar.Root>
			`);

			expect(screen.queryByText('AC')).toBe(null);

			await clock.tick(100);

			expect(screen.queryByText('AC')).not.toBe(null);
		});

		it('shows the fallback immediately when delay is 0', async () => {
			mockLoadingStatus(() => 'error');

			await renderFakeTimers(svelte`
				<Avatar.Root>
					<Avatar.Image />
					<Avatar.Fallback delay={0}>AC</Avatar.Fallback>
				</Avatar.Root>
			`);

			// No timers are advanced: `delay={0}` must render synchronously on mount.
			expect(screen.queryByText('AC')).not.toBe(null);
		});

		it('shows the fallback when delay changes to 0', async () => {
			mockLoadingStatus(() => 'error');

			const { setProps } = await renderFakeTimers(Test, { props: { delay: 100 } });

			expect(screen.queryByText('AC')).toBe(null);

			await setProps({ delay: 0 });

			expect(screen.queryByText('AC')).not.toBe(null);
		});

		it('keeps the fallback visible when delay changes from undefined to a number', async () => {
			mockLoadingStatus(() => 'error');

			const { setProps } = await renderFakeTimers(Test);

			expect(screen.queryByText('AC')).not.toBe(null);

			await setProps({ delay: 100 });

			expect(screen.queryByText('AC')).not.toBe(null);
		});

		it('keeps the fallback visible across a number -> undefined -> number delay change', async () => {
			mockLoadingStatus(() => 'error');

			const { setProps } = await renderFakeTimers(Test, { props: { delay: 100 } });

			// Fallback is hidden until the delay elapses.
			expect(screen.queryByText('AC')).toBe(null);

			// Removing the delay before it elapses shows the fallback immediately.
			await setProps({ delay: undefined });
			expect(screen.queryByText('AC')).not.toBe(null);

			// Restoring the delay must not re-hide the already-visible fallback.
			await setProps({ delay: 100 });
			expect(screen.queryByText('AC')).not.toBe(null);
		});
	});

	it.skipIf(!isJSDOM)(
		'keeps fallback mounted and image unmounted while the image is loading',
		async () => {
			mockLoadingStatus((src) => (src ? 'loading' : 'error'));

			const { user } = await render(svelte`
				<script lang="ts">let showImage = $state(false);</script>
				<div>
					<button onclick={() => (showImage = true)}>Show image</button>
					<Avatar.Root>
						<Avatar.Image data-testid="image" src={showImage ? 'avatar.png' : undefined} />
						<Avatar.Fallback data-testid="fallback">AC</Avatar.Fallback>
					</Avatar.Root>
				</div>
			`);

			expect(screen.queryByTestId('image')).toBe(null);
			expect(screen.getByTestId('fallback')).not.toBe(null);

			await user.click(screen.getByText('Show image'));

			expect(screen.queryByTestId('image')).toBe(null);
			expect(screen.getByTestId('fallback')).not.toBe(null);
		},
	);

	describe.skipIf(isJSDOM)('regression', () => {
		afterEach(() => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
		});

		it('keeps only one of image or fallback mounted when switching to image', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			mockLoadingStatus((src) => (src ? 'loaded' : 'error'));

			const style = `
				@keyframes test-exit {
					to {
						opacity: 0;
					}
				}

				.animation-test-fallback[data-ending-style] {
					animation: test-exit 2s;
				}
			`;

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { style } = $props();
						let showImage = $state(false);
					</script>
					<div>
						{@html '<style>' + style + '</style>'}
						<button onclick={() => (showImage = true)}>Show image</button>
						<Avatar.Root>
							<Avatar.Image data-testid="image" src={showImage ? 'avatar.png' : undefined} />
							<Avatar.Fallback class="animation-test-fallback" data-testid="fallback">
								AC
							</Avatar.Fallback>
						</Avatar.Root>
					</div>
				`,
				{ props: { style } },
			);

			expect(screen.queryByTestId('image')).toBe(null);
			expect(screen.getByTestId('fallback')).not.toBe(null);

			await user.click(screen.getByText('Show image'));

			// The fallback unmounts once the image reports `loaded` to the root, after the image mounts.
			await waitFor(() => {
				expect(screen.queryByTestId('fallback')).toBe(null);
			});
			expect(screen.queryByTestId('image')).not.toBe(null);
		});
	});
});
