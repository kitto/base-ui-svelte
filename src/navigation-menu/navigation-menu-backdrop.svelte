<!-- Ported from mui/base-ui packages/react/src/navigation-menu/backdrop/NavigationMenuBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { useNavigationMenuRootContext } from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuBackdropProps, NavigationMenuBackdropState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuBackdropProps = $props();

	const root = useNavigationMenuRootContext();

	const backdropState: NavigationMenuBackdropState = $derived({
		open: root.open,
		transitionStatus: root.transitionStatus,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={backdropState}
	bind:ref
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !root.mounted,
			style: {
				userSelect: 'none',
				WebkitUserSelect: 'none',
			},
		},
		elementProps,
	)}
	{children}
/>
