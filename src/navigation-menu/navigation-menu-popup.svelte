<!-- Ported from mui/base-ui packages/react/src/navigation-menu/popup/NavigationMenuPopup.tsx @ v1.9.0 -->
<script lang="ts">
	import { useNavigationMenuRootContext } from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuPositionerContext } from '../base/react/navigation-menu/positioner/NavigationMenuPositionerContext.svelte.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuPopupProps, NavigationMenuPopupState } from './types.js';

	let {
		render,
		class: className,
		style,
		id: idProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuPopupProps = $props();

	const uid = $props.id();
	const root = useNavigationMenuRootContext();
	const positioning = useNavigationMenuPositionerContext();
	const direction = useDirection();

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const popupState: NavigationMenuPopupState = $derived({
		open: root.open,
		transitionStatus: root.transitionStatus,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
	});

	// Ensure popup size transitions correctly when anchored to `bottom` (side=top) or `right` (side=left).
	const isPhysicalLeft = $derived(
		positioning.side === 'left' ||
			(direction() === 'rtl'
				? positioning.side === 'inline-end'
				: positioning.side === 'inline-start'),
	);
	const isOriginSide = $derived(positioning.side === 'top' || isPhysicalLeft);
</script>

<RenderElement
	tag="nav"
	{render}
	class={className}
	{style}
	state={popupState}
	bind:ref
	refs={[root.setPopupElement]}
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			id,
			tabindex: -1,
			style: isOriginSide
				? {
						position: 'absolute',
						[positioning.side === 'top' ? 'bottom' : 'top']: '0',
						[isPhysicalLeft ? 'right' : 'left']: '0',
					}
				: {},
		},
		getDisabledMountTransitionStyles(root.transitionStatus),
		elementProps,
	)}
	{children}
/>
