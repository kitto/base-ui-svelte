<!-- Ported from mui/base-ui packages/react/src/avatar/fallback/AvatarFallback.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useAvatarRootContext } from '../base/react/avatar/root/AvatarRootContext.js';
	import { avatarStateAttributesMapping } from '../base/react/avatar/root/stateAttributesMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { AvatarFallbackProps, AvatarFallbackState } from './types.js';

	/**
	 * Rendered when the image fails to load or when no image is provided.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Avatar](https://base-ui.com/react/components/avatar)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		delay = 0,
		children,
		...elementProps
	}: AvatarFallbackProps = $props();

	const context = useAvatarRootContext();
	let delayPassed = $state(untrack(() => delay) === 0);
	const timeout = useTimeout();

	$effect(() => {
		if (delay > 0) {
			timeout.start(delay, () => {
				delayPassed = true;
			});
		} else {
			// Once the fallback is shown without a delay, keep it visible. Otherwise a later
			// change from no delay to a number would re-hide an already-visible fallback.
			delayPassed = true;
		}
		return timeout.clear;
	});

	const fallbackState: AvatarFallbackState = $derived({
		imageLoadingStatus: context.imageLoadingStatus,
	});

	const enabled = $derived(context.imageLoadingStatus !== 'loaded' && (delay === 0 || delayPassed));
</script>

{#if enabled}
	<RenderElement
		tag="span"
		{render}
		class={className}
		{style}
		state={fallbackState}
		bind:ref
		stateAttributesMapping={avatarStateAttributesMapping}
		props={elementProps}
		{children}
	/>
{/if}
