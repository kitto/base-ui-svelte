<!-- Ported from mui/base-ui packages/react/src/avatar/image/AvatarImage.tsx @ v1.9.0 -->
<script lang="ts" module>
	// Svelte: which image last published a status to each root. A replaced image can leave after
	// its replacement has published (an outro keeps it), where React unmounts it first; its
	// cleanup then leaves the root's status alone.
	const owners = new WeakMap<object, object>();
</script>

<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useAvatarRootContext } from '../base/react/avatar/root/AvatarRootContext.js';
	import { avatarStateAttributesMapping } from '../base/react/avatar/root/stateAttributesMapping.js';
	import { useImageLoadingStatus } from '../base/react/avatar/image/useImageLoadingStatus.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { AvatarImageProps, AvatarImageState, ImageLoadingStatus } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<AvatarImageState> = {
		...avatarStateAttributesMapping,
		...transitionStatusMapping,
	};

	/**
	 * The image to be displayed in the avatar.
	 * Renders an `<img>` element.
	 *
	 * Documentation: [Base UI Avatar](https://base-ui.com/react/components/avatar)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		onLoadingStatusChange: onLoadingStatusChangeProp,
		keepMounted = false,
		// Split out so they are applied after every other prop: Safari and Firefox start fetching
		// as soon as `src` lands, ignoring a `loading` or `srcset` that arrives after it.
		sizes,
		srcset,
		src,
		...elementProps
	}: AvatarImageProps = $props();

	const context = useAvatarRootContext();
	const loadingStatus = useImageLoadingStatus(
		() => src,
		() => ({
			referrerpolicy: elementProps.referrerpolicy,
			crossorigin: elementProps.crossorigin,
			sizes,
			srcset,
		}),
		() => !keepMounted,
	);
	const imageLoadingStatus = $derived(loadingStatus.value);

	const isVisible = $derived(imageLoadingStatus === 'loaded');
	const transition = useTransitionStatus(() => isVisible);

	const imageRef: { current: HTMLImageElement | null } = { current: null };
	let initialCommit = true;

	// With `keepMounted`, the status comes from the rendered element itself, whose `load` event may
	// have already fired (cached images, or loads completed before hydration).
	useIsoLayoutEffect(
		() => {
			if (!keepMounted) {
				return;
			}

			const isInitialCommit = initialCommit;
			initialCommit = false;

			const image = imageRef.current;
			if (!image) {
				// The `render` element didn't forward the ref. Its own `load`/`error` events remain the
				// only source of truth, so don't overwrite the status they already reported.
				return;
			}

			if (!image.complete) {
				loadingStatus.set('loading');
				return;
			}

			const status = image.naturalWidth > 0 ? 'loaded' : 'error';
			loadingStatus.set(status);

			// An image that's already complete on the first commit was painted before hydration, so
			// mount it without going through `'starting'` to avoid replaying the enter animation.
			if (status === 'loaded' && isInitialCommit) {
				transition.setMounted(true);
			}
		},
		() => [
			keepMounted,
			src,
			srcset,
			sizes,
			elementProps.crossorigin,
			elementProps.referrerpolicy,
			render,
		],
	);

	const renderedStatusProps = $derived(
		keepMounted
			? {
					// Presence no longer implies the image loaded, so the not-loaded states need their own
					// styling hooks. Scoped to `keepMounted` so the default mode, where the element only
					// exists once loaded, doesn't pick them up while it animates out.
					'data-loading': imageLoadingStatus === 'loading' ? '' : undefined,
					'data-error': imageLoadingStatus === 'error' ? '' : undefined,
					// Until the image is displayable, the fallback owns the accessible name; without this
					// both would be exposed to assistive technology at once (including in server HTML).
					'aria-hidden': imageLoadingStatus !== 'loaded' || undefined,
					onload() {
						loadingStatus.set('loaded');
					},
					onerror() {
						loadingStatus.set('error');
					},
				}
			: undefined,
	);

	const owner = {};

	function handleLoadingStatusChange(status: ImageLoadingStatus) {
		onLoadingStatusChangeProp?.(status);
		owners.set(context, owner);
		context.setImageLoadingStatus(status);
	}

	useIsoLayoutEffect(
		() => {
			if (imageLoadingStatus !== 'idle') {
				handleLoadingStatusChange(imageLoadingStatus);
			}
		},
		() => [imageLoadingStatus],
	);

	useIsoLayoutEffect(
		() => {
			return () => {
				const current = owners.get(context);
				if (current && current !== owner) return;
				owners.delete(context);
				context.setImageLoadingStatus('idle');
			};
		},
		() => [context.setImageLoadingStatus],
	);

	useOpenChangeComplete(() => ({
		enabled: !isVisible,
		open: isVisible,
		ref: imageRef,
		onComplete() {
			if (!isVisible) {
				transition.setMounted(false);
			}
		},
	}));

	const imageState: AvatarImageState = $derived({
		imageLoadingStatus,
		// The element never unmounts with `keepMounted`, so an exit transition would play and then
		// reverse itself once the status is cleared. `data-loading`/`data-error` cover that state.
		transitionStatus:
			keepMounted && transition.transitionStatus === 'ending'
				? undefined
				: transition.transitionStatus,
	});

	const shouldRender = $derived(keepMounted || transition.mounted);

	const sourceProps = $derived.by(() => {
		const props: Record<string, unknown> = {};
		if (sizes !== undefined) {
			props.sizes = sizes;
		}
		if (srcset !== undefined) {
			props.srcset = srcset;
		}
		if (src !== undefined) {
			props.src = src;
		}
		return props;
	});
</script>

{#if shouldRender}
	<RenderElement
		tag="img"
		{render}
		class={className}
		{style}
		state={imageState}
		bind:ref
		refs={[imageRef]}
		{stateAttributesMapping}
		props={mergeProps(renderedStatusProps, elementProps, sourceProps)}
	/>
{/if}
