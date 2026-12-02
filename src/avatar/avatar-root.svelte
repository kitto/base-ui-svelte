<!-- Ported from mui/base-ui packages/react/src/avatar/root/AvatarRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import { setAvatarRootContext } from '../base/react/avatar/root/AvatarRootContext.js';
	import { avatarStateAttributesMapping } from '../base/react/avatar/root/stateAttributesMapping.js';
	import type { SetStateAction } from '../base/shims/react.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { AvatarRootProps, AvatarRootState, ImageLoadingStatus } from './types.js';

	/**
	 * Displays a user's profile picture, initials, or fallback icon.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Avatar](https://base-ui.com/react/components/avatar)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: AvatarRootProps = $props();

	let imageLoadingStatus = $state<ImageLoadingStatus>('idle');

	function setImageLoadingStatus(action: SetStateAction<ImageLoadingStatus>) {
		imageLoadingStatus = typeof action === 'function' ? action(imageLoadingStatus) : action;
	}

	// Not `state`: a local of that name makes `$state` read as a store.
	const rootState: AvatarRootState = $derived({ imageLoadingStatus });

	setAvatarRootContext({
		get imageLoadingStatus() {
			return imageLoadingStatus;
		},
		setImageLoadingStatus,
	});
</script>

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	stateAttributesMapping={avatarStateAttributesMapping}
	props={elementProps}
	{children}
/>
