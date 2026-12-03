<!-- Ported from mui/base-ui packages/react/src/select/positioner/SelectPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { inertValue } from '../base/utils/inertValue.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import {
		useSelectFloatingContext,
		useSelectRootContext,
	} from '../base/react/select/root/SelectRootContext.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import {
		setSelectPositionerContext,
		type SelectPositionerContext,
	} from '../base/react/select/positioner/SelectPositionerContext.js';
	import InternalBackdrop from '../base/react/utils/InternalBackdrop.svelte';
	import { DROPDOWN_COLLISION_AVOIDANCE } from '../base/react/internals/constants.js';
	import { clearStyles } from '../base/react/select/popup/utils.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { findItemIndex } from '../base/react/internals/itemEquality.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useAnchoredPopupScrollLock } from '../base/react/utils/useAnchoredPopupScrollLock.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectPositionerProps, SelectPositionerState } from './types.js';

	const FIXED = { position: 'fixed' } as const;

	/**
	 * Positions the select popup.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		anchor,
		class: className,
		render,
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
		disableAnchorTracking,
		alignItemWithTrigger = true,
		collisionAvoidance = DROPDOWN_COLLISION_AVOIDANCE,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectPositionerProps = $props();

	const store = useSelectRootContext();
	const floatingRootContext = useSelectFloatingContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const modal = $derived(store.useState('modal'));
	const openMethod = $derived(store.useState('openMethod'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const triggerElement = $derived(store.useState('triggerElement'));
	const isItemEqualToValue = $derived(store.useState('isItemEqualToValue'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const scrollUpArrowRef: { current: HTMLDivElement | null } = { current: null };
	const scrollDownArrowRef: { current: HTMLDivElement | null } = { current: null };

	let controlledAlignItemWithTriggerState = $state(untrack(() => alignItemWithTrigger));
	// React resets the state during render while unmounted; derive the same value here.
	const controlledAlignItemWithTrigger = $derived(
		!mounted ? alignItemWithTrigger : controlledAlignItemWithTriggerState,
	);
	$effect.pre(() => {
		if (!mounted && controlledAlignItemWithTriggerState !== alignItemWithTrigger) {
			controlledAlignItemWithTriggerState = alignItemWithTrigger;
		}
	});
	const alignItemWithTriggerActive = $derived(
		mounted && controlledAlignItemWithTrigger && openMethod !== 'touch',
	);

	// `useImperativeHandle(store.context.alignItemWithTriggerActiveRef, …)`
	useIsoLayoutEffect(() => {
		store.context.alignItemWithTriggerActiveRef.current = alignItemWithTriggerActive;
	});

	useAnchoredPopupScrollLock(
		() => (alignItemWithTriggerActive || modal) && open,
		() => openMethod === 'touch',
		() => positionerElement,
		() => triggerElement,
	);

	const positioning = useAnchorPositioning(() => ({
		anchor,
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
		disableAnchorTracking: disableAnchorTracking ?? alignItemWithTriggerActive,
		collisionAvoidance,
		keepMounted: true,
	}));

	const renderedSide = $derived(alignItemWithTriggerActive ? 'none' : positioning.side);
	const positionerStyles = $derived(
		alignItemWithTriggerActive ? FIXED : positioning.positionerStyles,
	);

	const positionerState: SelectPositionerState = $derived({
		open,
		side: renderedSide,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
	});

	useIsoLayoutEffect(
		() => {
			store.set('popupSide', positioning.side);
		},
		() => [store, positioning.side],
	);

	const setPositionerElement = store.useStateSetter('positionerElement');

	let prevMapSize = 0;

	function onMapChange(map: Map<Element, { index?: number | null | undefined } | null>) {
		if (store.context.valuesRef.current.length === 0) {
			return;
		}

		const prevSize = prevMapSize;
		prevMapSize = map.size;

		const eventDetails = createChangeEventDetails(REASONS.none);
		const currentValue = store.state.value;

		if (prevSize !== 0 && !store.state.multiple && currentValue !== null) {
			const selectedValueIndex = findItemIndex(
				store.context.valuesRef.current,
				currentValue,
				isItemEqualToValue,
			);
			if (selectedValueIndex === -1) {
				const initialSelectedValue = store.context.initialValueRef.current;
				const hasInitial =
					initialSelectedValue != null &&
					findItemIndex(
						store.context.valuesRef.current,
						initialSelectedValue,
						isItemEqualToValue,
					) !== -1;
				const nextValue = hasInitial ? initialSelectedValue : null;
				store.context.setValue(nextValue, eventDetails);

				if (nextValue === null) {
					store.set('selectedIndex', null);
					store.context.selectedItemTextRef.current = null;
				}
			}
		}

		if (prevSize !== 0 && store.state.multiple && Array.isArray(currentValue)) {
			const nextValue = currentValue.filter(
				(selectedItemValue) =>
					findItemIndex(store.context.valuesRef.current, selectedItemValue, isItemEqualToValue) !==
					-1,
			);
			if (nextValue.length !== currentValue.length) {
				store.context.setValue(nextValue, eventDetails);

				if (nextValue.length === 0) {
					store.set('selectedIndex', null);
					store.context.selectedItemTextRef.current = null;
				}
			}
		}

		if (store.state.open && alignItemWithTriggerActive) {
			store.update({
				scrollUpArrowVisible: false,
				scrollDownArrowVisible: false,
			});

			const stylesToClear = { height: '' };
			clearStyles(store.state.positionerElement, stylesToClear);
			clearStyles(store.context.popupRef.current, stylesToClear);
		}
	}

	// Svelte: React spreads `positioning` into the context value; here the context reads through it.
	const positionerContext = Object.defineProperties(
		{} as SelectPositionerContext,
		Object.getOwnPropertyDescriptors(positioning),
	);
	Object.defineProperties(positionerContext, {
		side: {
			get: () => renderedSide,
			enumerable: true,
		},
		alignItemWithTriggerActive: {
			get: () => alignItemWithTriggerActive,
			enumerable: true,
		},
		setControlledAlignItemWithTrigger: {
			value: (next: boolean) => {
				controlledAlignItemWithTriggerState = next;
			},
			enumerable: true,
		},
		scrollUpArrowRef: { value: scrollUpArrowRef, enumerable: true },
		scrollDownArrowRef: { value: scrollDownArrowRef, enumerable: true },
	});
	setSelectPositionerContext(positionerContext);
</script>

<CompositeList
	elementsRef={store.context.listRef}
	labelsRef={store.context.labelsRef}
	{onMapChange}
>
	{#if mounted && modal}
		<InternalBackdrop inert={inertValue(!open)} cutout={triggerElement} />
	{/if}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={positionerState}
		bind:ref
		refs={[setPositionerElement]}
		stateAttributesMapping={popupStateMapping}
		props={mergeProps(
			...getPositionerProps({
				styles: positionerStyles,
				transitionStatus,
				hidden: !mounted,
				inert: !open,
			}),
			elementProps,
		)}
		{children}
	/>
</CompositeList>
