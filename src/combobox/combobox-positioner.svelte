<!-- Ported from mui/base-ui packages/react/src/combobox/positioner/ComboboxPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { inertValue } from '../base/utils/inertValue.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import {
		useComboboxFloatingContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import {
		setComboboxPositionerContext,
		type ComboboxPositionerContext,
	} from '../base/react/combobox/positioner/ComboboxPositionerContext.js';
	import { useListEmpty } from '../base/react/combobox/utils/parts.js';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import { useComboboxPortalContext } from '../base/react/combobox/portal/ComboboxPortalContext.js';
	import { DROPDOWN_COLLISION_AVOIDANCE } from '../base/react/internals/constants.js';
	import InternalBackdrop from '../base/react/utils/InternalBackdrop.svelte';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useAnchoredPopupScrollLock } from '../base/react/utils/useAnchoredPopupScrollLock.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxPositionerProps, ComboboxPositionerState } from './types.js';

	/**
	 * Positions the popup against the trigger.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		anchor,
		// `useAnchorPositioning` applies the same defaults to the undefined values; the names
		// remain destructured to exclude the props from `elementProps`.
		positionMethod,
		side,
		align,
		sideOffset,
		alignOffset,
		collisionBoundary = 'clipping-ancestors',
		collisionPadding,
		arrowPadding,
		sticky,
		disableAnchorTracking = false,
		collisionAvoidance = DROPDOWN_COLLISION_AVOIDANCE,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxPositionerProps = $props();

	const store = useComboboxRootContext();
	const floatingRootContext = useComboboxFloatingContext();
	const keepMounted = useComboboxPortalContext();

	const modal = $derived(store.useState('modal'));
	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const openMethod = $derived(store.useState('openMethod'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const triggerElement = $derived(store.useState('triggerElement'));
	const inputElement = $derived(store.useState('inputElement'));
	const inputGroupElement = $derived(store.useState('inputGroupElement'));
	const inputInsidePopup = $derived(store.useState('inputInsidePopup'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const getEmpty = useListEmpty();
	const empty = $derived(getEmpty());
	const resolvedAnchor = $derived(
		anchor ?? (inputInsidePopup ? triggerElement : (inputGroupElement ?? inputElement)),
	);

	const positioning = useAnchorPositioning(() => ({
		anchor: resolvedAnchor,
		floatingRootContext,
		positionMethod,
		mounted,
		side,
		sideOffset,
		align,
		alignOffset,
		arrowPadding,
		collisionBoundary,
		collisionPadding,
		sticky,
		disableAnchorTracking,
		keepMounted: keepMounted.current,
		collisionAvoidance,
		lazyFlip: true,
	}));

	useAnchoredPopupScrollLock(
		() => open && modal,
		() => openMethod === 'touch',
		() => positionerElement,
		() => triggerElement,
	);

	const positionerState: ComboboxPositionerState = $derived({
		open,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
		empty,
	});

	useIsoLayoutEffect(
		() => {
			store.set('popupSide', positioning.side);
		},
		() => [store, positioning.side],
	);

	const setPositionerElement = store.useStateSetter('positionerElement');

	// Svelte: React passes `positioning` as the context value; here the context reads through it.
	setComboboxPositionerContext(
		Object.defineProperties(
			{} as ComboboxPositionerContext,
			Object.getOwnPropertyDescriptors(positioning),
		),
	);
</script>

{#if mounted && modal}
	<InternalBackdrop
		inert={inertValue(!open)}
		cutout={inputGroupElement ?? inputElement ?? triggerElement}
	/>
{/if}
<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={positionerState}
	bind:ref
	refs={[setPositionerElement as (element: HTMLElement | null) => void]}
	stateAttributesMapping={popupStateMapping}
	props={mergeProps(
		...getPositionerProps({
			styles: positioning.positionerStyles,
			transitionStatus,
			hidden: !mounted,
			inert: !open,
		}),
		elementProps,
	)}
	{children}
/>
