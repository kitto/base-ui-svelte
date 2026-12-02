<!-- Ported from mui/base-ui packages/react/src/tooltip/trigger/TooltipTrigger.tsx @ v1.9.0 -->
<script lang="ts" module>
	import { isElement } from '@floating-ui/utils/dom';
	import { getTarget } from '../base/react/floating-ui-react/utils/element.js';

	const TOOLTIP_TRIGGER_IDENTIFIER = 'data-base-ui-tooltip-trigger';

	function getTargetElement(event: Event): Element | null {
		const target = getTarget(event);
		return isElement(target) ? target : null;
	}
</script>

<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useValueAsRef } from '../base/utils/useValueAsRef.svelte.js';
	import { useTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import type { TooltipHandleStore } from '../base/react/tooltip/store/TooltipStore.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { usePopupHandleStore } from '../base/react/utils/popups/usePopupHandleStore.svelte.js';
	import { useTriggerDataForwarding } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useTooltipProviderContext } from '../base/react/tooltip/provider/TooltipProviderContext.svelte.js';
	import { safePolygon } from '../base/react/floating-ui-react/safePolygon.js';
	import { useDelayGroup } from '../base/react/floating-ui-react/components/FloatingDelayGroup.svelte.js';
	import { useFocus } from '../base/react/floating-ui-react/hooks/useFocus.svelte.js';
	import { useHoverReferenceInteraction } from '../base/react/floating-ui-react/hooks/useHoverReferenceInteraction.svelte.js';
	import {
		resolveHoverInteractionSharedState,
		useHoverInteractionSharedState,
	} from '../base/react/floating-ui-react/hooks/useHoverInteractionSharedState.js';
	import { getDelay } from '../base/react/floating-ui-react/hooks/useHoverShared.js';
	import { closest, contains } from '../base/react/floating-ui-react/utils/element.js';
	import { isMouseLikePointerType } from '../base/react/floating-ui-react/utils/event.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import * as TooltipTriggerDataAttributes from '../base/react/tooltip/trigger/TooltipTriggerDataAttributes.js';
	import { OPEN_DELAY } from '../base/react/tooltip/utils/constants.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import type { BaseUIEvent } from '../internal/merge-props.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { TooltipTriggerProps, TooltipTriggerState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		handle,
		payload,
		disabled: disabledProp,
		delay,
		closeOnClick = true,
		closeDelay,
		id: idProp,
		children,
		...elementProps
	}: TooltipTriggerProps<Payload> = $props();

	const uid = $props.id();
	const rootContext = useTooltipRootContext(true);
	const handleStore = usePopupHandleStore(() => handle);
	const store = $derived((handleStore() ?? rootContext) as TooltipHandleStore<Payload> | undefined);
	// svelte-ignore state_referenced_locally
	if (!store) {
		throw new Error(
			'Base UI: <Tooltip.Trigger> must be either used within a <Tooltip.Root> component or provided with a handle.',
		);
	}
	const getStore = () => store!;

	const thisTriggerId = $derived(useBaseUiId(idProp, uid));
	const isTriggerActive = $derived(getStore().useState('isTriggerActive', thisTriggerId));
	const isOpenedByThisTrigger = $derived(getStore().useState('isOpenedByTrigger', thisTriggerId));
	const floatingRootContext = $derived(getStore().useState('floatingRootContext'));

	const triggerElementRef: { current: HTMLElement | null } = { current: null };

	const closeDelayWithDefault = $derived(closeDelay ?? 0);

	const { registerTrigger, isMountedByThisTrigger } = useTriggerDataForwarding(
		() => thisTriggerId,
		triggerElementRef,
		getStore,
		() => ({
			payload,
			closeOnClick,
			closeDelay: closeDelayWithDefault,
		}),
	);

	const providerDelay = useTooltipProviderContext();
	const delayGroup = useDelayGroup(
		() => floatingRootContext,
		() => ({
			open: isOpenedByThisTrigger,
		}),
	);
	const { activeIdRef, delayRef, hasProvider } = delayGroup;
	const ownHoverInteraction = useHoverInteractionSharedState(untrack(() => floatingRootContext));
	const hoverInteraction = $derived(
		resolveHoverInteractionSharedState(floatingRootContext, ownHoverInteraction),
	);

	// `store.useSyncedValue('isInstantPhase', …)`, following the current store when a handle's
	// store changes.
	$effect.pre(() => {
		const currentStore = getStore();
		const value = delayGroup.isInstantPhase;
		untrack(() => {
			if (currentStore.state.isInstantPhase !== value) {
				currentStore.set('isInstantPhase', value);
			}
		});
	});

	const rootDisabled = $derived(getStore().useState('disabled'));
	const disabled = $derived(disabledProp ?? rootDisabled);
	const disabledRef = useValueAsRef(() => disabled);
	const trackCursorAxis = $derived(getStore().useState('trackCursorAxis'));
	const disableHoverablePopup = $derived(getStore().useState('disableHoverablePopup'));

	let isNestedTriggerHovered = false;
	const nestedTriggerOpenTimeout = useTimeout();
	// Local copy so it can be cleared on mouseLeave without resetting the hover hook's own pointerType.
	let pointerType: string | undefined = undefined;

	function getOpenDelay() {
		// Adjacent tooltips open instantly while the group is active.
		if (hasProvider && activeIdRef.current != null) {
			return 0;
		}
		return delay ?? providerDelay() ?? OPEN_DELAY;
	}

	function isEnabledNestedTriggerTarget(target: Element | null) {
		const triggerEl = triggerElementRef.current;
		if (!triggerEl || !target) {
			return false;
		}

		const nearestTrigger = closest(target, `[${TOOLTIP_TRIGGER_IDENTIFIER}]`);
		return (
			nearestTrigger !== null && nearestTrigger !== triggerEl && contains(triggerEl, nearestTrigger)
		);
	}

	function detectNestedTriggerHover(target: Element | null) {
		const nestedTriggerHovered = isEnabledNestedTriggerTarget(target);

		isNestedTriggerHovered = nestedTriggerHovered;
		if (nestedTriggerHovered) {
			hoverInteraction.openChangeTimeout.clear();
			hoverInteraction.restTimeout.clear();
			hoverInteraction.restTimeoutPending = false;
			nestedTriggerOpenTimeout.clear();
		}
		return nestedTriggerHovered;
	}

	const handleClose = $derived(
		!disableHoverablePopup && trackCursorAxis !== 'both' ? safePolygon() : null,
	);

	const hoverProps = useHoverReferenceInteraction(
		() => floatingRootContext,
		() => ({
			enabled: !disabled,
			mouseOnly: true,
			move: false,
			handleClose,
			restMs: getOpenDelay,
			delay() {
				if (closeDelay == null && hasProvider) {
					return { close: getDelay(delayRef.current, 'close') };
				}
				return { close: closeDelayWithDefault };
			},
			triggerElementRef,
			isActiveTrigger: isTriggerActive,
			isClosing: () => getStore().select('transitionStatus') === 'ending',
			shouldOpen() {
				return !isNestedTriggerHovered;
			},
		}),
	);

	const focus = useFocus(
		() => floatingRootContext,
		() => ({ enabled: !disabled }),
	);

	function handleNestedTriggerHover(event: MouseEvent) {
		const currentStore = getStore();
		const wasNestedTriggerHovered = isNestedTriggerHovered;
		const target = getTargetElement(event);
		const nestedTriggerHovered = detectNestedTriggerHover(target);
		const triggerEl = triggerElementRef.current;
		const targetInsideTrigger = triggerEl && target && contains(triggerEl, target);

		// Only close hover-opened parents. Focus/click-like opens remain owned by
		// their original interaction and should not be clobbered by nested hover.
		if (
			nestedTriggerHovered &&
			currentStore.select('open') &&
			currentStore.select('lastOpenChangeReason') === REASONS.triggerHover
		) {
			currentStore.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
			return;
		}

		if (
			wasNestedTriggerHovered &&
			!nestedTriggerHovered &&
			targetInsideTrigger &&
			!disabledRef.current &&
			!currentStore.select('open') &&
			triggerEl &&
			// Match the hover hook's non-strict mouse fallback for mouse-only event sequences.
			isMouseLikePointerType(pointerType)
		) {
			const open = () => {
				if (!isNestedTriggerHovered && !disabledRef.current && !currentStore.select('open')) {
					currentStore.setOpen(
						true,
						createChangeEventDetails(REASONS.triggerHover, event, triggerEl),
					);
				}
			};

			const openDelay = getOpenDelay();

			// With `move: false`, the hover hook only listens to mouseenter/mouseleave
			// on the parent trigger. Leaving a nested child for the parent area fires
			// no event the hook can react to, so reopen locally.
			if (openDelay === 0) {
				nestedTriggerOpenTimeout.clear();
				open();
			} else {
				nestedTriggerOpenTimeout.start(openDelay, open);
			}
		}
	}

	const rootTriggerProps = $derived(
		getStore().useState(
			'appliedTriggerProps',
			isMountedByThisTrigger() || trackCursorAxis !== 'none',
		),
	);

	const state: TooltipTriggerState = $derived({ open: isOpenedByThisTrigger });

	const refs = [registerTrigger, triggerElementRef];
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	{refs}
	stateAttributesMapping={triggerOpenStateMapping}
	props={mergeProps(
		hoverProps() ?? EMPTY_OBJECT,
		focus.reference,
		rootTriggerProps,
		{
			onmouseover(event: MouseEvent) {
				handleNestedTriggerHover(event);
			},
			onfocusin(event: BaseUIEvent<FocusEvent>) {
				if (isEnabledNestedTriggerTarget(getTargetElement(event))) {
					event.preventBaseUIHandler();
				}
			},
			onmouseleave() {
				isNestedTriggerHovered = false;
				nestedTriggerOpenTimeout.clear();
				pointerType = undefined;
			},
			onpointerenter(event: PointerEvent) {
				pointerType = event.pointerType;
			},
			onpointerdown(event: PointerEvent) {
				const currentStore = getStore();
				pointerType = event.pointerType;
				currentStore.set('closeOnClick', closeOnClick);
				if (closeOnClick && !currentStore.select('open')) {
					currentStore.cancelPendingOpen(event);
				}
			},
			onclick(event: MouseEvent) {
				const currentStore = getStore();
				if (closeOnClick && !currentStore.select('open')) {
					currentStore.cancelPendingOpen(event);
				}
			},
			id: thisTriggerId,
			[TooltipTriggerDataAttributes.triggerDisabled]: disabled ? '' : undefined,
			[TOOLTIP_TRIGGER_IDENTIFIER]: disabled ? undefined : '',
		},
		elementProps,
	)}
	{children}
/>
