// Ported from mui/base-ui packages/react/src/avatar/image/AvatarImage.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, afterEach, it } from 'vitest';
import { Avatar } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

type MockImage = {
	complete: boolean;
	naturalWidth: number;
	onload: (() => void) | null;
	onerror: (() => void) | null;
	referrerPolicy: string;
	crossOrigin: string | null;
	sizes: string;
	src: string;
	srcset: string;
};

// 1x1 transparent PNG
const TRANSPARENT_IMAGE_DATA_URI =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/**
 * When `completeOnSet` is true, simulates cached-image behavior: setting a
 * source immediately marks the image as complete before an async load event.
 */
function mockImageLoading({ completeOnSet = false, naturalWidth = 100 } = {}) {
	const OriginalImage = window.Image;
	const images: MockImage[] = [];

	window.Image = function MockImage() {
		let srcValue = '';
		let srcSetValue = '';
		const obj: MockImage = {
			complete: false,
			naturalWidth: 0,
			onload: null,
			onerror: null,
			referrerPolicy: '',
			crossOrigin: null,
			sizes: '',
			get src() {
				return srcValue;
			},
			set src(value: string) {
				srcValue = value;
				if (completeOnSet) {
					obj.complete = true;
					obj.naturalWidth = naturalWidth;
				}
			},
			get srcset() {
				return srcSetValue;
			},
			set srcset(value: string) {
				srcSetValue = value;
				if (completeOnSet) {
					obj.complete = true;
					obj.naturalWidth = naturalWidth;
				}
			},
		};
		images.push(obj);
		return obj;
	} as unknown as typeof window.Image;

	return {
		images,
		restore() {
			window.Image = OriginalImage;
		},
	};
}

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped tests
// below call it.
function renderToString(_component: unknown, _options?: unknown): { hydrate: () => void } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}

const KeepMountedImage = svelte`
	<script lang="ts">let { src, onLoadingStatusChange } = $props();</script>
	<Avatar.Root>
		<Avatar.Image data-testid="image" keepMounted {src} {onLoadingStatusChange} />
		<Avatar.Fallback>JD</Avatar.Fallback>
	</Avatar.Root>
`;

describe('<Avatar.Image />', () => {
	const { render } = createRenderer();

	let restoreImage: () => void;

	function installImageMock(options?: Parameters<typeof mockImageLoading>[0]) {
		restoreImage();
		const imageMock = mockImageLoading(options);
		restoreImage = imageMock.restore;
		return imageMock;
	}

	beforeEach(() => {
		restoreImage = mockImageLoading({ completeOnSet: true }).restore;
	});

	afterEach(() => {
		restoreImage();
	});

	describeConformance(Avatar.Image, () => ({
		render,
		refInstanceof: window.HTMLImageElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Avatar.Root><Part src="test.png" {...partProps} bind:ref /></Avatar.Root>
		`,
	}));

	// Ours: a Svelte outro keeps the replaced image mounted after its replacement has loaded.
	// A real browser, for the outro's element.animate.
	it.skipIf(isJSDOM)(
		'keeps the root loaded when a replaced image leaves after its replacement',
		async () => {
			const { setProps } = await render(
				svelte`
				<script lang="ts">
					import { fly } from 'svelte/transition';
					let { src } = $props();
				</script>
				<Avatar.Root>
					{#key src}
						<span out:fly={{ duration: 40 }}><Avatar.Image {src} /></span>
					{/key}
					<Avatar.Fallback>AC</Avatar.Fallback>
				</Avatar.Root>
			`,
				{ props: { src: 'a.png' } },
			);
			await waitFor(() => expect(screen.queryByText('AC')).toBe(null));
			await setProps({ src: 'b.png' });
			await new Promise((resolve) => setTimeout(resolve, 120));
			expect(screen.queryByText('AC')).toBe(null);
		},
	);

	it.skipIf(!isJSDOM)('passes native image props to the rendered image', async () => {
		await render(svelte`
			<Avatar.Root>
				<Avatar.Image
					crossorigin="anonymous"
					data-testid="image"
					referrerpolicy="no-referrer"
					sizes="48px"
					src="avatar.png"
					srcset="avatar.png 1x, avatar@2x.png 2x"
				/>
			</Avatar.Root>
		`);

		const image = screen.getByTestId('image');
		expect(image).toHaveAttribute('crossorigin', 'anonymous');
		expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
		expect(image).toHaveAttribute('sizes', '48px');
		expect(image).toHaveAttribute('srcset', 'avatar.png 1x, avatar@2x.png 2x');
	});

	it.skipIf(!isJSDOM)('shows the image when only srcSet is provided', async () => {
		await render(svelte`
			<Avatar.Root>
				<Avatar.Image data-testid="image" sizes="48px" srcset="avatar.png 1x" />
				<Avatar.Fallback>JD</Avatar.Fallback>
			</Avatar.Root>
		`);

		expect(screen.getByTestId('image')).toHaveAttribute('srcset', 'avatar.png 1x');
		expect(screen.queryByText('JD')).toBe(null);
	});

	it.skipIf(!isJSDOM)('passes responsive image props to the loading probe', async () => {
		const imageMock = installImageMock();

		await render(svelte`
			<Avatar.Root>
				<Avatar.Image sizes="48px" src="fallback.png" srcset="avatar.png 1x, avatar@2x.png 2x" />
			</Avatar.Root>
		`);

		expect(imageMock.images[0].sizes).toBe('48px');
		expect(imageMock.images[0].srcset).toBe('avatar.png 1x, avatar@2x.png 2x');
		expect(imageMock.images[0].src).toBe('fallback.png');
	});

	describe.skipIf(!isJSDOM)('prop: onLoadingStatusChange', () => {
		const Test = svelte`
			<script lang="ts">let { onLoadingStatusChange } = $props();</script>
			<Avatar.Root>
				<Avatar.Image src="avatar.png" {onLoadingStatusChange} />
			</Avatar.Root>
		`;

		it('fires when the image loads', async () => {
			const imageMock = installImageMock();
			const onLoadingStatusChange = vi.fn();

			await render(Test, { props: { onLoadingStatusChange } });

			await waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
			});

			await act(async () => {
				imageMock.images.at(-1)?.onload?.();
			});

			await waitFor(() => {
				expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
					'loading',
					'loaded',
				]);
			});
		});

		it('fires when the image errors', async () => {
			const imageMock = installImageMock();
			const onLoadingStatusChange = vi.fn();

			await render(Test, { props: { onLoadingStatusChange } });

			await waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
			});

			await act(async () => {
				imageMock.images.at(-1)?.onerror?.();
			});

			await waitFor(() => {
				expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
					'loading',
					'error',
				]);
			});
		});

		it('fires for cached image errors without emitting idle', async () => {
			installImageMock({ completeOnSet: true, naturalWidth: 0 });
			const onLoadingStatusChange = vi.fn();

			await render(Test, { props: { onLoadingStatusChange } });

			await waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith('error');
			});

			expect(onLoadingStatusChange).not.toHaveBeenCalledWith('idle');
		});
	});

	describe('prop: keepMounted', () => {
		it.skipIf(!isJSDOM)('mounts the image while loading without preloading it', async () => {
			const imageMock = installImageMock();

			await render(KeepMountedImage, { props: { src: 'avatar.png' } });

			expect(screen.getByTestId('image')).toHaveAttribute('src', 'avatar.png');
			expect(screen.getByText('JD')).not.toBe(null);
			expect(imageMock.images.length).toBe(0);
		});

		it.skipIf(!isJSDOM)('derives the status from the rendered element load event', async () => {
			const onLoadingStatusChange = vi.fn();

			await render(KeepMountedImage, { props: { src: 'avatar.png', onLoadingStatusChange } });

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				'loading',
				'loaded',
			]);
		});

		it.skipIf(!isJSDOM)('keeps the image mounted when it fails to load', async () => {
			const onLoadingStatusChange = vi.fn();

			await render(KeepMountedImage, { props: { src: 'avatar.png', onLoadingStatusChange } });

			await fireEvent.error(screen.getByTestId('image'));

			await waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith('error');
			});
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				'loading',
				'error',
			]);
			expect(screen.getByTestId('image')).not.toBe(null);
			expect(screen.getByText('JD')).not.toBe(null);
		});

		it.skipIf(!isJSDOM)('calls the user onError handler', async () => {
			const onError = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onError } = $props();</script>
					<Avatar.Root>
						<Avatar.Image data-testid="image" keepMounted src="avatar.png" onerror={onError} />
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { onError } },
			);

			await fireEvent.error(screen.getByTestId('image'));

			await waitFor(() => {
				expect(onError).toHaveBeenCalledTimes(1);
			});
			expect(screen.getByText('JD')).not.toBe(null);
		});

		it.skipIf(!isJSDOM)('calls the user onLoad handler', async () => {
			const onLoad = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onLoad } = $props();</script>
					<Avatar.Root>
						<Avatar.Image data-testid="image" keepMounted src="avatar.png" onload={onLoad} />
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { onLoad } },
			);

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(onLoad).toHaveBeenCalledTimes(1);
			});
			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
		});

		it.skipIf(!isJSDOM)('lets a user handler prevent the status update', async () => {
			const onLoadingStatusChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onLoadingStatusChange } = $props();</script>
					<Avatar.Root>
						<Avatar.Image
							data-testid="image"
							keepMounted
							onload={(event) => event.preventBaseUIHandler()}
							{onLoadingStatusChange}
							src="avatar.png"
						/>
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { onLoadingStatusChange } },
			);

			await fireEvent.load(screen.getByTestId('image'));

			expect(screen.getByTestId('image')).toHaveAttribute('data-loading');
			expect(screen.getByText('JD')).not.toBe(null);
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(['loading']);
		});

		// DIVERGENCE: the reset keys on the `render` prop changing, and a React element is a new
		// value whenever its `src` changes. A Svelte render snippet is the same function whatever
		// state it reads, so a `src` that only lives inside the snippet does not reset the status.
		// Pass `src` to Avatar.Image instead (covered by "resets the status when the src prop changes").
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('resets the status when a rendered image changes source', async () => {
			const onLoadingStatusChange = vi.fn();

			const { setProps } = await render(
				svelte`
					<script lang="ts">let { src, onLoadingStatusChange } = $props();</script>
					<Avatar.Root>
						<Avatar.Image keepMounted {onLoadingStatusChange}>
							{#snippet render(props)}<img alt="" data-testid="image" {src} {...props} />{/snippet}
						</Avatar.Image>
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { src: 'avatar-1.png', onLoadingStatusChange } },
			);

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			onLoadingStatusChange.mockClear();

			await setProps({ src: 'avatar-2.png' });

			await waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
			});
			expect(screen.getByText('JD')).not.toBe(null);

			// The reset status must be able to resolve again from the new load.
			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				'loading',
				'loaded',
			]);
		});

		it.skipIf(!isJSDOM)('resets the status when the src prop changes', async () => {
			const onLoadingStatusChange = vi.fn();

			const { setProps } = await render(KeepMountedImage, {
				props: { src: 'avatar-1.png', onLoadingStatusChange },
			});

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			onLoadingStatusChange.mockClear();

			await setProps({ src: 'avatar-2.png' });

			await waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
			});
			expect(screen.getByText('JD')).not.toBe(null);
		});

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('renders the image in the server HTML and resolves cached images on hydration', async () => {
			restoreImage();
			restoreImage = () => {};

			await new Promise<void>((resolve, reject) => {
				const img = new window.Image();
				img.onload = () => resolve();
				img.onerror = () => reject(new Error('Failed to preload test image'));
				img.src = TRANSPARENT_IMAGE_DATA_URI;
			});

			const { hydrate } = renderToString(
				svelte`
					<script lang="ts">let { src } = $props();</script>
					<Avatar.Root>
						<Avatar.Image data-testid="image" keepMounted {src} alt="Jane Doe" />
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { src: TRANSPARENT_IMAGE_DATA_URI } },
			);

			expect(screen.getByTestId('image')).toHaveAttribute('src', TRANSPARENT_IMAGE_DATA_URI);
			expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
			expect(screen.queryByRole('img')).toBe(null);
			expect(screen.getByText('JD')).toBeVisible();
			await waitFor(() => {
				expect((screen.getByTestId('image') as HTMLImageElement).complete).toBe(true);
			});

			hydrate();

			expect(screen.getByRole('img', { name: 'Jane Doe' })).toHaveAttribute(
				'src',
				TRANSPARENT_IMAGE_DATA_URI,
			);
			expect(screen.getByTestId('image')).not.toHaveAttribute('aria-hidden');
			expect(screen.queryByText('JD')).toBe(null);
		});

		it.skipIf(isJSDOM)('loads the image without a detached preload', async () => {
			// Fail the test if the detached preload is used
			restoreImage();
			const OriginalImage = window.Image;
			const constructed: unknown[] = [];
			class TrackedImage extends OriginalImage {
				constructor(...args: []) {
					super(...args);
					constructed.push(this);
				}
			}
			window.Image = TrackedImage as typeof window.Image;
			restoreImage = () => {
				window.Image = OriginalImage;
			};

			await render(KeepMountedImage, { props: { src: TRANSPARENT_IMAGE_DATA_URI } });

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			expect(screen.getByTestId('image')).toHaveAttribute('src', TRANSPARENT_IMAGE_DATA_URI);
			expect(constructed.length).toBe(0);
		});

		it.skipIf(isJSDOM)('reports an error when there is no source', async () => {
			restoreImage();
			restoreImage = () => {};
			const onLoadingStatusChange = vi.fn();

			await render(KeepMountedImage, { props: { onLoadingStatusChange } });

			// A source-less image is `complete` with `naturalWidth === 0`, which the
			// layout effect resolves to `error` without waiting for an event.
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(['error']);
			expect(screen.getByText('JD')).not.toBe(null);
		});

		it.skipIf(isJSDOM)('preserves loaded status when the render element changes', async () => {
			restoreImage();
			restoreImage = () => {};
			const onLoadingStatusChange = vi.fn();

			const { setProps } = await render(
				svelte`
					<script lang="ts">let { className, src, onLoadingStatusChange } = $props();</script>
					<Avatar.Root>
						<Avatar.Image keepMounted {onLoadingStatusChange}>
							{#snippet render(props)}
								<img alt="" class={className} data-testid="image" {src} {...props} />
							{/snippet}
						</Avatar.Image>
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { className: 'initial', src: TRANSPARENT_IMAGE_DATA_URI, onLoadingStatusChange } },
			);

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			onLoadingStatusChange.mockClear();

			await setProps({ className: 'updated' });

			expect(screen.getByTestId('image')).toHaveClass('updated');
			expect(onLoadingStatusChange).not.toHaveBeenCalled();
		});

		it.skipIf(!isJSDOM)('hides the image from assistive technology until it loads', async () => {
			await render(svelte`
				<Avatar.Root>
					<Avatar.Image alt="Jane Doe" data-testid="image" keepMounted src="avatar.png" />
					<Avatar.Fallback>JD</Avatar.Fallback>
				</Avatar.Root>
			`);

			// Only the fallback names the avatar while both are in the DOM.
			expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
			expect(screen.queryByRole('img')).toBe(null);

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.getByTestId('image')).not.toHaveAttribute('aria-hidden');
			});
			expect(screen.getByRole('img', { name: 'Jane Doe' })).not.toBe(null);
		});

		it.skipIf(!isJSDOM)(
			'keeps the image hidden from assistive technology after an error',
			async () => {
				await render(svelte`
					<Avatar.Root>
						<Avatar.Image alt="Jane Doe" data-testid="image" keepMounted src="avatar.png" />
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`);

				await fireEvent.error(screen.getByTestId('image'));

				await waitFor(() => {
					expect(screen.getByTestId('image')).toHaveAttribute('data-error');
				});
				expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
				expect(screen.getByText('JD')).not.toBe(null);
			},
		);

		it.skipIf(!isJSDOM)(
			'hides the image from assistive technology again when the source changes',
			async () => {
				const { setProps } = await render(
					svelte`
						<script lang="ts">let { src } = $props();</script>
						<Avatar.Root>
							<Avatar.Image alt="Jane Doe" data-testid="image" keepMounted {src} />
							<Avatar.Fallback>JD</Avatar.Fallback>
						</Avatar.Root>
					`,
					{ props: { src: 'avatar-1.png' } },
				);

				await fireEvent.load(screen.getByTestId('image'));

				await waitFor(() => {
					expect(screen.getByTestId('image')).not.toHaveAttribute('aria-hidden');
				});

				await setProps({ src: 'avatar-2.png' });

				await waitFor(() => {
					expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
				});
			},
		);

		it.skipIf(!isJSDOM)('preserves an explicitly provided aria-hidden value', async () => {
			await render(svelte`
				<Avatar.Root>
					<Avatar.Image
						alt="Jane Doe"
						aria-hidden={false}
						data-testid="image"
						keepMounted
						src="avatar.png"
					/>
					<Avatar.Fallback>JD</Avatar.Fallback>
				</Avatar.Root>
			`);

			expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'false');

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});
			expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'false');
		});

		it.skipIf(!isJSDOM)('marks the not-loaded states with data attributes', async () => {
			await render(KeepMountedImage, { props: { src: 'avatar.png' } });

			expect(screen.getByTestId('image')).toHaveAttribute('data-loading');

			await fireEvent.load(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.getByTestId('image')).not.toHaveAttribute('data-loading');
			});
			expect(screen.getByTestId('image')).not.toHaveAttribute('data-error');

			await fireEvent.error(screen.getByTestId('image'));

			await waitFor(() => {
				expect(screen.getByTestId('image')).toHaveAttribute('data-error');
			});
		});

		it.skipIf(!isJSDOM)('does not override source props in a render callback', async () => {
			await render(svelte`
				<Avatar.Root>
					<Avatar.Image keepMounted>
						{#snippet render(props)}
							<img
								alt=""
								data-testid="image"
								sizes="48px"
								src="avatar.png"
								srcset="avatar.png 1x"
								{...props}
							/>
						{/snippet}
					</Avatar.Image>
					<Avatar.Fallback>JD</Avatar.Fallback>
				</Avatar.Root>
			`);

			const image = screen.getByTestId('image');
			expect(image).toHaveAttribute('sizes', '48px');
			expect(image).toHaveAttribute('src', 'avatar.png');
			expect(image).toHaveAttribute('srcset', 'avatar.png 1x');
		});

		it.skipIf(!isJSDOM)(
			'applies the source props after the ones configuring the request',
			async () => {
				let keys: string[] = [];
				function capture(props: Record<string, unknown>) {
					keys = Object.keys(props);
					return '';
				}

				await render(
					svelte`
						<script lang="ts">let { capture } = $props();</script>
						<Avatar.Root>
							<Avatar.Image
								keepMounted
								src="avatar.png"
								loading="lazy"
								sizes="48px"
								srcset="avatar.png 1x, avatar@2x.png 2x"
							>
								{#snippet render(props)}{capture(props)}<img alt="" {...props} />{/snippet}
							</Avatar.Image>
							<Avatar.Fallback>JD</Avatar.Fallback>
						</Avatar.Root>
					`,
					{ props: { capture } },
				);

				// Safari and Firefox start fetching as soon as `src` lands. Anything configuring that
				// request has to be applied before it.
				expect(keys.indexOf('src')).toBeGreaterThan(keys.indexOf('loading'));
				expect(keys.indexOf('src')).toBeGreaterThan(keys.indexOf('sizes'));
				expect(keys.indexOf('src')).toBeGreaterThan(keys.indexOf('srcset'));
			},
		);

		it.skipIf(isJSDOM)(
			'keeps the status reported by an element that does not forward a ref',
			async () => {
				restoreImage();
				restoreImage = () => {};
				const onLoadingStatusChange = vi.fn();

				// The ref is deliberately dropped: some image wrappers keep it for themselves. Svelte
				// forwards a ref as a symbol-keyed attachment, which Object.entries leaves out.
				const { setProps } = await render(
					svelte`
						<script lang="ts">
							let { className, src, onLoadingStatusChange } = $props();
							const withoutRef = (props) => Object.fromEntries(Object.entries(props));
						</script>
						<Avatar.Root>
							<Avatar.Image keepMounted {onLoadingStatusChange}>
								{#snippet render(props)}
									<img alt="" {...withoutRef(props)} class={className} data-testid="image" {src} />
								{/snippet}
							</Avatar.Image>
							<Avatar.Fallback>JD</Avatar.Fallback>
						</Avatar.Root>
					`,
					{
						props: { className: 'initial', src: TRANSPARENT_IMAGE_DATA_URI, onLoadingStatusChange },
					},
				);

				await waitFor(() => {
					expect(screen.queryByText('JD')).toBe(null);
				});

				// Without an element to read, the effect must not overwrite the status the `load` event
				// already reported, or the fallback reappears over a loaded image.
				await setProps({ className: 'updated' });

				expect(screen.queryByText('JD')).toBe(null);
				// No element to read means no `loading` is reported, but nothing overwrites `loaded`.
				expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(['loaded']);
			},
		);

		it.skipIf(isJSDOM)('resets the status when the source changes to an unloaded one', async () => {
			restoreImage();
			restoreImage = () => {};
			const onLoadingStatusChange = vi.fn();

			const { setProps } = await render(KeepMountedImage, {
				props: { src: TRANSPARENT_IMAGE_DATA_URI, onLoadingStatusChange },
			});

			await waitFor(() => {
				expect(screen.queryByText('JD')).toBe(null);
			});

			// The browser reports `complete === false` synchronously after the source changes, which
			// is what the reset relies on.
			await setProps({ src: '/missing-avatar.png' });

			expect(screen.getByTestId('image')).toHaveAttribute('data-loading');

			await waitFor(() => {
				expect(screen.getByTestId('image')).toHaveAttribute('data-error');
			});
			// The cached first source resolves in the initial layout effect, so it never reports
			// `loading`; the swap to an unloaded source does.
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				'loaded',
				'loading',
				'error',
			]);
		});
	});

	describe.skipIf(isJSDOM)('animations', () => {
		afterEach(() => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
		});

		it('triggers enter animation via data-starting-style when mounting', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			let transitionFinished = false;
			const getAnimations = vi.fn((): Animation[] => []);

			function notifyTransitionFinished() {
				transitionFinished = true;
			}

			// Svelte: an attachment stands in for the ref callback.
			function handleImageRef(element: Element) {
				(element as HTMLImageElement).getAnimations = getAnimations;
			}

			const style = `
				.animation-test-image {
					transition: opacity 1ms;
				}

				.animation-test-image[data-starting-style],
				.animation-test-image[data-ending-style] {
					opacity: 0;
				}
			`;

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { style, notifyTransitionFinished, handleImageRef } = $props();
						let showImage = $state(false);
					</script>
					<div>
						{@html '<style>' + style + '</style>'}
						<button onclick={() => (showImage = true)}>Show image</button>
						<Avatar.Root>
							<Avatar.Image
								class="animation-test-image"
								data-testid="image"
								ontransitionend={notifyTransitionFinished}
								{@attach handleImageRef}
								src={showImage ? 'avatar.png' : undefined}
							/>
						</Avatar.Root>
					</div>
				`,
				{ props: { style, notifyTransitionFinished, handleImageRef } },
			);
			expect(screen.queryByTestId('image')).toBe(null);

			await user.click(screen.getByText('Show image'));

			await waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(screen.getByTestId('image')).not.toBe(null);
			expect(getAnimations).not.toHaveBeenCalled();
		});

		const HideImage = svelte`
			<script lang="ts">
				let { style } = $props();
				let showImage = $state(true);
			</script>
			<div>
				{@html '<style>' + style + '</style>'}
				<button onclick={() => (showImage = false)}>Hide image</button>
				<Avatar.Root>
					<Avatar.Image
						class="animation-test-image"
						data-testid="image"
						src={showImage ? 'avatar.png' : undefined}
					/>
				</Avatar.Root>
			</div>
		`;

		it('applies data-ending-style before unmount', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const style = `
				@keyframes test-anim {
					to {
						opacity: 0;
					}
				}

				.animation-test-image[data-ending-style] {
					animation: test-anim 1ms;
				}
			`;

			await render(HideImage, { props: { style } });
			expect(screen.getByTestId('image')).not.toBe(null);

			// `user.click` can yield a frame, which is long enough for the 1ms animation to finish.
			await fireEvent.click(screen.getByText('Hide image'));

			expect(screen.getByTestId('image')).toHaveAttribute('data-ending-style');

			await waitFor(() => {
				expect(screen.queryByTestId('image')).toBe(null);
			});
		});

		it('does not apply the not-loaded state attributes without keepMounted', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const style = `
				@keyframes test-anim {
					to {
						opacity: 0;
					}
				}

				.animation-test-image[data-ending-style] {
					animation: test-anim 200ms;
				}
			`;

			const { user } = await render(HideImage, { props: { style } });

			await user.click(screen.getByText('Hide image'));

			await waitFor(() => {
				expect(screen.getByTestId('image')).toHaveAttribute('data-ending-style');
			});

			// The status attributes belong to `keepMounted`. In the default mode the element only
			// exists once the image loaded, so it must not pick them up while it animates out.
			expect(screen.getByTestId('image')).not.toHaveAttribute('data-error');
			expect(screen.getByTestId('image')).not.toHaveAttribute('data-loading');
		});

		it('does not apply data-ending-style with keepMounted', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			restoreImage();
			restoreImage = () => {};

			const style = `
				@keyframes test-anim {
					to {
						opacity: 0;
					}
				}

				.animation-test-image[data-ending-style] {
					animation: test-anim 1ms;
				}
			`;

			const { setProps } = await render(
				svelte`
					<script lang="ts">let { style, src } = $props();</script>
					<div>
						{@html '<style>' + style + '</style>'}
						<Avatar.Root>
							<Avatar.Image class="animation-test-image" data-testid="image" keepMounted {src} />
						</Avatar.Root>
					</div>
				`,
				{ props: { style, src: TRANSPARENT_IMAGE_DATA_URI } },
			);

			await waitFor(() => {
				expect(screen.getByTestId('image')).not.toHaveAttribute('data-loading');
			});

			// The element never unmounts, so an exit animation would run and then reverse itself.
			// `data-loading` carries the state instead.
			await setProps({ src: '/missing-avatar.png' });

			expect(screen.getByTestId('image')).not.toHaveAttribute('data-ending-style');
			expect(screen.getByTestId('image')).toHaveAttribute('data-loading');
		});

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay the enter animation for a cached image on hydration', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			restoreImage();
			restoreImage = () => {};

			await new Promise<void>((resolve, reject) => {
				const img = new window.Image();
				img.onload = () => resolve();
				img.onerror = () => reject(new Error('Failed to preload test image'));
				img.src = TRANSPARENT_IMAGE_DATA_URI;
			});

			const { hydrate } = renderToString(
				svelte`
					<script lang="ts">let { src } = $props();</script>
					<Avatar.Root>
						<Avatar.Image data-testid="image" keepMounted {src} alt="" />
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { src: TRANSPARENT_IMAGE_DATA_URI } },
			);

			await waitFor(() => {
				expect((screen.getByTestId('image') as HTMLImageElement).complete).toBe(true);
			});

			hydrate();

			// The browser painted the image before hydration, so animating it in would flash.
			expect(screen.getByTestId('image')).not.toHaveAttribute('data-starting-style');
		});
	});

	describe.skipIf(isJSDOM)('cached images', () => {
		// 1x1 transparent PNG
		const DATA_URI =
			'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not flash fallback for a cached image during SSR hydration', async () => {
			// Restore real Image so this test exercises actual browser caching
			restoreImage();

			// Pre-load so the browser cache has the decoded image
			await new Promise<void>((resolve, reject) => {
				const img = new window.Image();
				img.onload = () => resolve();
				img.onerror = () => reject(new Error('Failed to preload test image'));
				img.src = DATA_URI;
			});

			// Server render: layout effects don't run, so fallback is in the HTML
			const { hydrate } = renderToString(
				svelte`
					<script lang="ts">let { src } = $props();</script>
					<Avatar.Root>
						<Avatar.Image {src} alt="Jane Doe" />
						<Avatar.Fallback>JD</Avatar.Fallback>
					</Avatar.Root>
				`,
				{ props: { src: DATA_URI } },
			);

			expect(screen.getByText('JD')).toBeVisible();
			expect(screen.queryByRole('img')).toBe(null);

			hydrate();

			expect(screen.getByRole('img')).toHaveAttribute('src', DATA_URI);
			expect(screen.queryByText('JD')).toBe(null);
		});
	});

	it.skipIf(!isJSDOM)('shows the image immediately for a cached src', async () => {
		await render(svelte`
			<Avatar.Root>
				<Avatar.Image src="https://example.com/cached-avatar.png" alt="Jane Doe" />
				<Avatar.Fallback>JD</Avatar.Fallback>
			</Avatar.Root>
		`);

		expect(screen.getByRole('img')).toHaveAttribute('src', 'https://example.com/cached-avatar.png');
		expect(screen.queryByText('JD')).toBe(null);
	});
});
