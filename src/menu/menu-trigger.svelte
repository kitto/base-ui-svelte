<!-- Ported from mui/base-ui packages/react/src/menu/trigger/MenuTrigger.tsx @ v1.9.0 -->
<script lang="ts" module>
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { PATIENT_CLICK_THRESHOLD } from '../base/react/internals/constants.js';

	function useStickIfOpen(getOpen: () => boolean, getOpenReason: () => string | null) {
		const stickIfOpenTimeout = useTimeout();
		let stickIfOpen = $state(false);

		useIsoLayoutEffect(
			() => {
				const open = getOpen();
				if (open && getOpenReason() === REASONS.triggerHover) {
					// Only allow "patient" clicks to close the menu if it's open.
					// If they clicked within 500ms of the menu opening, keep it open.
					stickIfOpen = true;
					stickIfOpenTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
						stickIfOpen = false;
					});
				} else if (!open) {
					stickIfOpenTimeout.clear();
					stickIfOpen = false;
				}
			},
			// `lastOpenChangeReason` is read untracked: this only runs when `open` changes.
			() => [getOpen()],
		);

		return () => stickIfOpen;
	}
</script>

<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import { ownerDocument } from '../base/utils/owner.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { safePolygon } from '../base/react/floating-ui-react/safePolygon.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useFocus } from '../base/react/floating-ui-react/hooks/useFocus.svelte.js';
	import { useHoverReferenceInteraction } from '../base/react/floating-ui-react/hooks/useHoverReferenceInteraction.svelte.js';
	import {
		useFloatingNodeId,
		useFloatingParentNodeId,
		useFloatingTree,
	} from '../base/react/floating-ui-react/components/FloatingTree.svelte.js';
	import { FloatingTreeStore } from '../base/react/floating-ui-react/components/FloatingTreeStore.js';
	import { contains } from '../base/react/floating-ui-react/utils/element.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { pressableTriggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { isMouseWithinBounds } from '../base/react/utils/getPseudoElementBounds.js';
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { useCompositeRootContext } from '../base/react/internals/composite/root/CompositeRootContext.svelte.js';
	import { findRootOwnerId } from '../base/react/menu/utils/findRootOwnerId.js';
	import { usePopupHandleStore } from '../base/react/utils/popups/usePopupHandleStore.svelte.js';
	import { useTriggerDataForwarding } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useTriggerFocusGuards } from '../base/react/utils/popups/useTriggerFocusGuards.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useMixedToggleClickHandler } from '../base/react/utils/useMixedToggleClickHandler.svelte.js';
	import { useMenubarContext } from '../base/react/menubar/MenubarContext.svelte.js';
	import type { MenuParent } from '../base/react/menu/root/MenuRoot.js';
	import type { MenuStore } from '../base/react/menu/store/MenuStore.js';
	import FocusGuard from '../base/react/utils/FocusGuard.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuTriggerProps, MenuTriggerState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled: disabledProp = false,
		nativeButton = true,
		id: idProp,
		openOnHover: openOnHoverProp,
		delay = 100,
		closeDelay = 0,
		handle,
		payload,
		children,
		...elementProps
	}: MenuTriggerProps<Payload> = $props();

	const uid = $props.id();
	const rootContext = useMenuRootContext(true);
	const handleStore = usePopupHandleStore(() => handle);
	const store = $derived((handleStore() ?? rootContext?.store) as MenuStore<Payload> | undefined);
	// svelte-ignore state_referenced_locally
	if (!store) {
		throw new Error(
			'Base UI: <Menu.Trigger> must be either used within a <Menu.Root> component or provided with a handle.',
		);
	}
	const getStore = () => store!;

	const thisTriggerId = $derived(useBaseUiId(idProp, uid));

	const isTriggerActive = $derived(getStore().useState('isTriggerActive', thisTriggerId));
	const floatingRootContext = $derived(getStore().useState('floatingRootContext'));
	const isOpenedByThisTrigger = $derived(getStore().useState('isOpenedByTrigger', thisTriggerId));
	const controlsId = $derived(getStore().useState('triggerControlsId', thisTriggerId));

	const triggerElementRef: { current: HTMLElement | null } = { current: null };

	const menubarContext = useMenubarContext(true);
	const parent: MenuParent = $derived(
		menubarContext ? { type: 'menubar', context: menubarContext } : { type: undefined },
	);
	const compositeRootContext = useCompositeRootContext(true);
	const floatingTreeRootFromContext = useFloatingTree();

	const floatingTreeRoot: FloatingTreeStore =
		floatingTreeRootFromContext ?? new FloatingTreeStore();

	const floatingNodeId = useFloatingNodeId(floatingTreeRoot, `${uid}-node`);
	const floatingParentNodeId = useFloatingParentNodeId();

	const { registerTrigger, isMountedByThisTrigger } = useTriggerDataForwarding(
		() => thisTriggerId,
		triggerElementRef,
		getStore,
		() => ({
			payload,
			closeDelay,
			parent,
			floatingTreeRoot,
			floatingNodeId,
			floatingParentNodeId,
			keyboardEventRelay: compositeRootContext?.relayKeyboardEvent,
		}),
	);

	const isInMenubar = $derived(parent.type === 'menubar');

	const rootDisabled = $derived(getStore().useState('disabled'));

	const disabled = $derived(
		disabledProp || rootDisabled || (parent.type === 'menubar' && parent.context.disabled),
	);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	$effect(() => {
		const opened = isOpenedByThisTrigger;
		const parentType = parent.type;
		const currentStore = getStore();
		untrack(() => {
			if (!opened && parentType === undefined) {
				currentStore.context.allowMouseUpTriggerRef.current = false;
			}
		});
	});

	const triggerRef: { current: HTMLElement | null } = { current: null };
	const allowMouseUpTriggerTimeout = useTimeout();

	function handleDocumentMouseUp(mouseEvent: MouseEvent) {
		if (!triggerRef.current) {
			return;
		}

		const currentStore = getStore();
		allowMouseUpTriggerTimeout.clear();
		currentStore.context.allowMouseUpTriggerRef.current = false;

		const mouseUpTarget = mouseEvent.target as Element | null;

		if (
			contains(triggerRef.current, mouseUpTarget) ||
			contains(currentStore.select('positionerElement'), mouseUpTarget) ||
			mouseUpTarget === triggerRef.current
		) {
			return;
		}

		if (mouseUpTarget != null && findRootOwnerId(mouseUpTarget) === currentStore.select('rootId')) {
			return;
		}

		if (isMouseWithinBounds(mouseEvent, triggerRef.current)) {
			return;
		}

		floatingTreeRoot.events.emit('close', { domEvent: mouseEvent, reason: REASONS.cancelOpen });
	}

	$effect(() => {
		const opened = isOpenedByThisTrigger;
		const currentStore = getStore();
		return untrack(() => {
			const doc = ownerDocument(triggerRef.current);

			if (opened && currentStore.select('lastOpenChangeReason') === REASONS.triggerHover) {
				doc.addEventListener('mouseup', handleDocumentMouseUp, { once: true });

				return () => {
					doc.removeEventListener('mouseup', handleDocumentMouseUp);
				};
			}

			return undefined;
		});
	});

	const parentMenubarHasSubmenuOpen = $derived(
		parent.type === 'menubar' && parent.context.hasSubmenuOpen,
	);
	const openOnHover = $derived(openOnHoverProp ?? parentMenubarHasSubmenuOpen);

	const handleClose = $derived(safePolygon({ blockPointerEvents: !isInMenubar }));

	// svelte-ignore state_referenced_locally
	const hoverProps = useHoverReferenceInteraction(floatingRootContext, () => ({
		enabled:
			openOnHover &&
			!disabled &&
			(!isInMenubar || (parentMenubarHasSubmenuOpen && !isMountedByThisTrigger())),
		handleClose,
		mouseOnly: true,
		move: false,
		restMs: parent.type === undefined ? delay : undefined,
		delay: { close: closeDelay },
		triggerElementRef,
		externalTree: floatingTreeRoot,
		isActiveTrigger: isTriggerActive,
		isClosing: () => getStore().select('transitionStatus') === 'ending',
	}));

	// Whether to ignore clicks to open the menu.
	// `lastOpenChangeReason` doesn't need to be reactive here, as we need to run this
	// only when `isOpenedByThisTrigger` changes.
	const stickIfOpen = useStickIfOpen(
		() => isOpenedByThisTrigger,
		() => getStore().select('lastOpenChangeReason'),
	);

	const click = useClick(
		() => floatingRootContext,
		() => ({
			enabled: !disabled,
			event: isOpenedByThisTrigger && isInMenubar ? 'click' : 'mousedown',
			toggle: true,
			ignoreMouse: false,
			stickIfOpen: parent.type === undefined ? stickIfOpen() : false,
		}),
	);

	// svelte-ignore state_referenced_locally
	const focus = useFocus(floatingRootContext, () => ({
		enabled: !disabled && parentMenubarHasSubmenuOpen,
	}));

	const mixedToggleHandlers = useMixedToggleClickHandler(() => ({
		open: isOpenedByThisTrigger,
		enabled: isInMenubar,
		mouseDownAction: 'open',
	}));

	const rootTriggerProps = $derived(getStore().useState('triggerProps', isMountedByThisTrigger()));
	// A filterable menu keeps real focus inside its popup and publishes what its trigger needs.
	const filterTriggerProps = $derived(getStore().useState('filterTriggerProps'));

	// svelte-ignore state_referenced_locally
	const { handlePreFocusGuardFocus, handleFocusTargetFocus } = useTriggerFocusGuards(
		store,
		triggerElementRef,
	);

	const state: MenuTriggerState = $derived({
		disabled,
		open: isOpenedByThisTrigger,
	});

	const refs = [triggerRef, buttonRef, registerTrigger, triggerElementRef];
	const elementPropsList = $derived([
		mergeProps(focus.reference, click.reference),
		hoverProps() ?? EMPTY_OBJECT,
		rootTriggerProps,
		{
			'aria-haspopup': 'menu' as const,
			'aria-controls': controlsId,
			id: thisTriggerId,
			onmousedown: (event: MouseEvent) => {
				const currentStore = getStore();
				if (currentStore.select('open')) {
					return;
				}

				// mousedown -> mouseup on menu item should not trigger it within 200ms.
				allowMouseUpTriggerTimeout.start(200, () => {
					currentStore.context.allowMouseUpTriggerRef.current = true;
				});

				const doc = ownerDocument(event.currentTarget as Element);
				doc.addEventListener('mouseup', handleDocumentMouseUp, { once: true });
			},
		},
		filterTriggerProps,
		isInMenubar ? { role: 'menuitem' } : {},
		mixedToggleHandlers(),
		elementProps,
		getButtonProps,
	]);
</script>

{#if isInMenubar}
	<CompositeItem
		tag="button"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		{refs}
		props={elementPropsList}
		stateAttributesMapping={pressableTriggerOpenStateMapping}
		{children}
	/>
{:else}
	{#if isOpenedByThisTrigger}
		<FocusGuard
			refs={[getStore().context.beforeTriggerFocusGuardRef]}
			onfocus={handlePreFocusGuardFocus}
		/>
	{/if}
	<RenderElement
		tag="button"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		{refs}
		stateAttributesMapping={pressableTriggerOpenStateMapping}
		props={mergeProps(...elementPropsList)}
		{children}
	/>
	{#if isOpenedByThisTrigger}
		<FocusGuard
			refs={[getStore().context.triggerFocusTargetRef]}
			onfocus={handleFocusTargetFocus}
		/>
	{/if}
{/if}
