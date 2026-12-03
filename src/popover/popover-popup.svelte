<!-- Ported from mui/base-ui packages/react/src/popover/popup/PopoverPopup.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { isHTMLElement } from '@floating-ui/utils/dom';
	import FloatingFocusManager from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import { useHoverFloatingInteraction } from '../base/react/floating-ui-react/hooks/useHoverFloatingInteraction.svelte.js';
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { usePopoverPositionerContext } from '../base/react/popover/positioner/PopoverPositionerContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { COMPOSITE_KEYS } from '../base/react/internals/composite/composite.js';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import { setClosePartContext, useClosePartCount } from '../base/react/utils/closePart.svelte.js';
	import {
		FOCUSABLE_POPUP_PROPS,
		createDefaultInitialFocus,
	} from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverPopupProps, PopoverPopupState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		initialFocus,
		finalFocus,
		children,
		...elementProps
	}: PopoverPopupProps = $props();

	const store = usePopoverRootContext();

	const positioner = usePopoverPositionerContext();
	const insideToolbar = useToolbarRootContext(true) != null;
	const closeParts = useClosePartCount();

	const open = $derived(store.useState('open'));
	const openMethod = $derived(store.useState('openMethod'));
	const instantType = $derived(store.useState('instantType'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const popupProps = $derived(store.useState('popupProps'));
	const titleId = $derived(store.useState('titleElementId'));
	const descriptionId = $derived(store.useState('descriptionElementId'));
	const modal = $derived(store.useState('modal'));
	const mounted = $derived(store.useState('mounted'));
	const openReason = $derived(store.useState('openChangeReason'));
	const activeTriggerElement = $derived(store.useState('activeTriggerElement'));
	const floatingContext = $derived(store.useState('floatingRootContext'));
	const floatingId = $derived(floatingContext.useState('floatingId'));
	const disabled = $derived(store.useState('disabled'));
	const openOnHover = $derived(store.useState('openOnHover'));
	const closeDelay = $derived(store.useState('closeDelay'));

	useOpenChangeComplete(() => ({
		open,
		ref: store.context.popupRef,
		onComplete() {
			if (untrack(() => open)) {
				store.context.onOpenChangeComplete?.(true);
			}
		},
	}));

	// The popover store's floating root context never changes.
	useHoverFloatingInteraction(store.useState('floatingRootContext'), () => ({
		enabled: openOnHover && !disabled,
		closeDelay,
	}));

	const resolvedInitialFocus = $derived(
		initialFocus === undefined ? createDefaultInitialFocus(store.context.popupRef) : initialFocus,
	);

	const focusManagerModal = $derived(modal !== false && closeParts.hasClosePart);
	store.useSyncedValue('focusManagerModal', () => focusManagerModal);

	const setPopupElement = store.useStateSetter('popupElement');

	const state: PopoverPopupState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		instant: instantType,
		transitionStatus,
	});

	setClosePartContext(closeParts.context);
</script>

<FloatingFocusManager
	context={floatingContext}
	openInteractionType={openMethod}
	modal={focusManagerModal}
	disabled={!mounted || openReason === REASONS.triggerHover}
	initialFocus={resolvedInitialFocus}
	returnFocus={finalFocus}
	restoreFocus="popup"
	getInsideElements={() => [store.context.beforeTriggerFocusGuardRef.current]}
	previousFocusableElement={isHTMLElement(activeTriggerElement) ? activeTriggerElement : undefined}
	nextFocusableElement={store.context.triggerFocusTargetRef}
	beforeContentFocusGuardRef={store.context.beforeContentFocusGuardRef}
>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[store.context.popupRef, setPopupElement]}
		stateAttributesMapping={popupTransitionStateMapping}
		props={mergeProps(
			popupProps,
			{
				id: floatingId,
				role: 'dialog',
				...FOCUSABLE_POPUP_PROPS,
				'aria-labelledby': titleId,
				'aria-describedby': descriptionId,
				onkeydown(event: KeyboardEvent) {
					if (insideToolbar && COMPOSITE_KEYS.has(event.key)) {
						event.stopPropagation();
					}
				},
			},
			getDisabledMountTransitionStyles(transitionStatus),
			elementProps,
		)}
		{children}
	/>
</FloatingFocusManager>
