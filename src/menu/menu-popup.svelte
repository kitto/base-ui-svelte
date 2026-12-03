<!--
	Ported from mui/base-ui packages/react/src/menu/popup/MenuPopup.tsx @ v1.9.0 (`MenuPopup` and
	`MenuPopupPlain`) and packages/react/src/menu/filter-root/MenuFilterPopup.tsx @ v1.9.0.
	Svelte: one part. Under a filter root it renders a `dialog` that keeps focus on the input, as
	`MenuFilterPopup` does.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import { relayNestedPopupEvents } from '../base/react/internals/portalEventRelay.js';
	import { untrack } from 'svelte';
	import FloatingFocusManager from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import type { FloatingFocusManagerProps } from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import { useHoverFloatingInteraction } from '../base/react/floating-ui-react/hooks/useHoverFloatingInteraction.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import type { MenuRoot } from '../base/react/menu/root/MenuRoot.js';
	import { useMenuPositionerContext } from '../base/react/menu/positioner/MenuPositionerContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { COMPOSITE_KEYS } from '../base/react/internals/composite/composite.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import { useMenuSubmenuRootContext } from '../base/react/menu/submenu-root/MenuSubmenuRootContext.svelte.js';
	import { useRenderedId } from '../base/react/internals/resolveRenderedId.js';
	import { resolvePopupLabel } from '../base/react/internals/resolvePopupLabel.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import {
		useMenuFilterImpl,
		useMenuFilterImplContext,
		type MenuFilterParentHandoff,
	} from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import { useMenuFilterPopup } from '../base/react/menu/filter-root/useMenuFilterPopup.svelte.js';
	import { useVirtualFocusParentHandoff } from '../base/react/menu/filter-root/useVirtualFocusParentHandoff.svelte.js';
	import type { MenuPopupProps, MenuPopupState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		finalFocus,
		id: idProp,
		initialFocus: initialFocusProp,
		children,
		...elementProps
	}: MenuPopupProps & {
		initialFocus?: FloatingFocusManagerProps['initialFocus'] | undefined;
	} = $props();

	const rootContext = useMenuRootContext();
	const store = rootContext.store;
	const inheritedSubmenuRootContext = useMenuSubmenuRootContext();
	const positionerContext = useMenuPositionerContext();
	const insideToolbar = useToolbarRootContext(true) != null;

	const open = $derived(store.useState('open'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const popupProps = $derived(store.useState('popupProps'));
	const mounted = $derived(store.useState('mounted'));
	const instantType = $derived(store.useState('instantType'));
	const activeTriggerElement = $derived(store.useState('activeTriggerElement'));
	const parent = $derived(store.useState('parent'));
	const lastOpenChangeReason = $derived(store.useState('lastOpenChangeReason'));
	const rootId = $derived(store.useState('rootId'));
	const floatingContext = $derived(store.useState('floatingRootContext'));
	const floatingTreeRoot = $derived(store.useState('floatingTreeRoot'));
	const closeDelay = $derived(store.useState('closeDelay'));
	const hoverEnabled = $derived(store.useState('hoverEnabled'));
	const disabled = $derived(store.useState('disabled'));
	const openMethod = $derived(store.useState('openMethod'));
	const activeTriggerId = $derived(store.useState('activeTriggerId'));
	const listElement = $derived(store.useState('listElement'));

	const NO_PARENT_HANDOFF: MenuFilterParentHandoff = {
		parentVirtualFocusRef: undefined,
		handleFocus: undefined,
	};

	// `MenuFilterPopup`: a filter root's popup is a dialog whose input holds real focus.
	const filterable = useMenuFilterImpl() !== null;
	const filterInteractionProps = filterable
		? useMenuFilterPopup(() => rootContext.orientation)
		: undefined;

	// Only a menu under a filter root hands focus back to a filterable parent.
	const parentHandoff = useMenuFilterImplContext()
		? useVirtualFocusParentHandoff(
				store,
				() => parent,
				() => open,
				() => rootContext.virtualFocus,
			)
		: NO_PARENT_HANDOFF;

	const filterInitialFocus: FloatingFocusManagerProps['initialFocus'] = $derived.by(() => {
		const openedByHover = open && lastOpenChangeReason === REASONS.triggerHover;
		const mayFocusInput =
			parent.type !== 'menu' ||
			(open &&
				(openMethod === 'keyboard' ||
					lastOpenChangeReason === REASONS.listNavigation ||
					lastOpenChangeReason === REASONS.triggerHover ||
					lastOpenChangeReason === REASONS.triggerPress));

		// The input holds real focus; the popup is never the focus target.
		if (!mayFocusInput) {
			return false;
		}
		const method = openMethod;
		return () => {
			// A tap would raise the on-screen keyboard, but a screen reader press (such as an iOS
			// VoiceOver double-tap) still reports a touch and needs the input focused.
			const touchOpen = (method === 'touch' || method === 'pen') && !store.context.virtualPress;
			if (openedByHover || touchOpen) {
				return false;
			}
			return store.context.virtualFocusRef?.current ?? false;
		};
	});

	const renderedId = $derived(
		useRenderedId(
			{ id: idProp, render },
			rootContext.defaultFloatingId,
			rootContext.setRenderedFloatingId,
		),
	);
	const id = $derived(renderedId[0]);

	const ariaLabelledBy = $derived(
		resolvePopupLabel(
			{
				'aria-label': elementProps['aria-label'] as string | undefined,
				'aria-labelledby': elementProps['aria-labelledby'] as string | undefined,
			},
			activeTriggerElement,
			activeTriggerId,
		),
	);

	// A dialog's menu can render under a submenu provider; only the actual submenu inherits it.
	const submenuRootContext = $derived(
		parent.type === 'menu' ? inheritedSubmenuRootContext : undefined,
	);
	const isContextMenu = $derived(parent.type === 'context-menu');

	const initialFocus: FloatingFocusManagerProps['initialFocus'] = $derived.by(() => {
		if (filterable) {
			return filterInitialFocus;
		}
		if (initialFocusProp === undefined && listElement && parent.type !== 'menu') {
			const list = listElement;
			return () => {
				// A keyboard or screen reader open highlights an item, which list navigation focuses.
				if (store.state.activeIndex !== null) {
					return false;
				}
				// The list holds the `menu` role, so a pointer open lands focus on it rather than on the
				// presentational popup.
				return list;
			};
		}
		return initialFocusProp ?? parent.type !== 'menu';
	});

	useOpenChangeComplete(() => ({
		open,
		ref: store.context.popupRef,
		onComplete() {
			if (untrack(() => open)) {
				store.context.onOpenChangeComplete?.(true);
			}
		},
	}));

	$effect(() => {
		const events = floatingTreeRoot.events;
		return untrack(() => {
			function handleClose(event: {
				domEvent: Event | undefined;
				reason: MenuRoot.ChangeEventReason;
			}) {
				store.setOpen(false, createChangeEventDetails(event.reason, event.domEvent));
			}

			events.on('close', handleClose);

			return () => {
				events.off('close', handleClose);
			};
		});
	});

	// svelte-ignore state_referenced_locally
	useHoverFloatingInteraction(floatingContext, () => ({
		enabled: hoverEnabled && !disabled && !isContextMenu && parent.type !== 'menubar',
		closeDelay,
	}));

	const setPopupElement = store.useStateSetter('popupElement');

	const state: MenuPopupState = $derived({
		transitionStatus,
		side: positionerContext.side,
		align: positionerContext.align,
		open,
		nested: parent.type === 'menu',
		instant: instantType,
	});

	const returnFocus = $derived(
		parent.type === undefined ||
			isContextMenu ||
			!!activeTriggerElement ||
			(parent.type === 'menubar' && lastOpenChangeReason !== REASONS.outsidePress),
	);

	// Internal defaults rather than consumer targets, so focus that already moved is respected.
	const dynamicReturnFocus = $derived(
		submenuRootContext?.getReturnElement ?? parentHandoff.parentVirtualFocusRef,
	);

	const finalPopupProps = $derived(
		mergeProps(
			popupProps,
			{
				id,
				// A rendered `Menu.List` carries the `menu` semantics instead.
				...(listElement
					? { role: 'presentation' }
					: {
							role: 'menu',
							// `menu` is implicitly vertical, so only the non-default value needs to be
							// rendered.
							'aria-orientation':
								rootContext.orientation === 'horizontal' ? 'horizontal' : undefined,
							'aria-labelledby': ariaLabelledBy,
						}),
				onkeydown(event: KeyboardEvent) {
					submenuRootContext?.onPopupKeyDown?.(event);
					if (insideToolbar && COMPOSITE_KEYS.has(event.key)) {
						event.stopPropagation();
					}
				},
				onfocusin: parentHandoff.handleFocus,
			},
			getDisabledMountTransitionStyles(transitionStatus),
			filterInteractionProps,
			elementProps,
			filterable ? { role: 'dialog' } : undefined,
			{ 'data-rootownerid': rootId } as Record<string, string>,
		),
	);

	// A filterable popup sees the focus and keys of the submenus nested in it, as React's portals
	// bubble them through the component tree.
	const relayKey = createAttachmentKey();
	const relayNestedEvents = relayNestedPopupEvents(['focusin', 'keydown'], () => ({
		focusin: finalPopupProps.onfocusin as ((event: Event) => void) | undefined,
		keydown: finalPopupProps.onkeydown as ((event: Event) => void) | undefined,
	}));
</script>

<FloatingFocusManager
	context={floatingContext}
	openInteractionType={openMethod}
	modal={isContextMenu}
	disabled={!mounted}
	returnFocus={finalFocus ?? dynamicReturnFocus ?? returnFocus}
	explicitReturnFocus={finalFocus === undefined && dynamicReturnFocus ? false : undefined}
	{initialFocus}
	restoreFocus
	getInsideElements={parent.type === undefined
		? () => [store.context.beforeTriggerFocusGuardRef.current]
		: undefined}
	externalTree={parent.type !== 'menubar' ? floatingTreeRoot : undefined}
	previousFocusableElement={activeTriggerElement as HTMLElement | null}
	nextFocusableElement={parent.type === undefined ? store.context.triggerFocusTargetRef : undefined}
	beforeContentFocusGuardRef={store.context.beforeContentFocusGuardRef}
>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[store.context.popupRef, setPopupElement, renderedId[1]]}
		stateAttributesMapping={popupTransitionStateMapping}
		props={filterable ? { ...finalPopupProps, [relayKey]: relayNestedEvents } : finalPopupProps}
		{children}
	/>
</FloatingFocusManager>
