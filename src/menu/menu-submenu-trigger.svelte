<!--
	Ported from mui/base-ui packages/react/src/menu/submenu-trigger/MenuSubmenuTrigger.tsx @ v1.9.0
	(`MenuSubmenuTriggerPlain`).
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { isElementDisabled } from '../base/utils/isElementDisabled.js';
	import { warn } from '../base/utils/warn.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { platform } from '../base/utils/platform/index.js';
	import { getTarget } from '../base/utils/shadowDom.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { safePolygon } from '../base/react/floating-ui-react/safePolygon.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useHoverReferenceInteraction } from '../base/react/floating-ui-react/hooks/useHoverReferenceInteraction.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { useMenuItem } from '../base/react/menu/item/useMenuItem.svelte.js';
	import { useMenuPositionerContext } from '../base/react/menu/positioner/MenuPositionerContext.svelte.js';
	import { useTriggerRegistration } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useMenuSubmenuRootContext } from '../base/react/menu/submenu-root/MenuSubmenuRootContext.svelte.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import { useMenuFilterItem } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type { MenuSubmenuTriggerProps, MenuSubmenuTriggerState } from './types.js';

	const VOICE_OVER_EXPANDED_PROPS = { 'aria-expanded': undefined };

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		label,
		id: idProp,
		nativeButton = false,
		openOnHover = true,
		delay = 100,
		closeDelay = 0,
		disabled: disabledProp = false,
		children,
		...elementProps
	}: MenuSubmenuTriggerProps = $props();

	// Hides the item once a filter root's query filters it out.
	const filterItem = useMenuFilterItem(() => ({ label }), 'submenu-trigger');

	const uid = $props.id();
	const context = useMenuRootContext(true);
	if (context?.parent.type !== 'menu') {
		throw new Error('Base UI: <Menu.SubmenuTrigger> must be placed in <Menu.SubmenuRoot>.');
	}

	const menuPositionerContext = useMenuPositionerContext();
	const submenuRootContext = useMenuSubmenuRootContext();

	const store = context.store;
	const parentMenuStore = context.parent.store;

	const listItem = useCompositeListItem(() => ({ guess: true, label }));
	const thisTriggerId = $derived(useBaseUiId(idProp, uid));

	const open = $derived(store.useState('open'));
	let focusReturnedThroughGuard = false;
	const positionerElement = $derived(store.useState('positionerElement'));
	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const floatingTreeRoot = $derived(store.useState('floatingTreeRoot'));
	const popupId = $derived(store.useState('triggerPopupId', thisTriggerId));

	const baseRegisterTrigger = useTriggerRegistration(
		() => thisTriggerId,
		() => store,
	);

	// Reads the latest `closeDelay` when it runs.
	function registerTrigger(element: Element | null) {
		baseRegisterTrigger(element);

		untrack(() => {
			const activeTriggerElement = store.select('activeTriggerElement');
			if (
				element !== null &&
				store.select('open') &&
				(activeTriggerElement === element || store.select('activeTriggerId') == null)
			) {
				store.update({
					activeTriggerId: thisTriggerId ?? null,
					activeTriggerElement: element,
					closeDelay,
				});
			}
		});
	}

	const triggerElementRef: { current: HTMLElement | null } = { current: null };

	function handleTriggerElementRef(el: HTMLElement | null) {
		triggerElementRef.current = el;
		store.set('activeTriggerElement', el);
	}

	// A ref callback does not re-fire when the id changes, so register the rendered element here.
	useIsoLayoutEffect(
		() => {
			registerTrigger(triggerElementRef.current);
			return () => registerTrigger(null);
		},
		() => [thisTriggerId],
	);

	useIsoLayoutEffect(
		() => {
			const element = positionerElement;
			if (!open || !element) {
				return undefined;
			}

			function handleGuardFocusOut(event: FocusEvent) {
				if (getTarget(event) === store.context.beforeContentFocusGuardRef.current) {
					focusReturnedThroughGuard = event.relatedTarget === triggerElementRef.current;
				}
			}

			// Observe focus leaving the guard inside its positioner. When the portal is in a shadow
			// root, the trigger's focus event can report the shadow host as `relatedTarget`.
			element.addEventListener('focusout', handleGuardFocusOut, true);
			return () => {
				focusReturnedThroughGuard = false;
				element.removeEventListener('focusout', handleGuardFocusOut, true);
			};
		},
		() => [open, positionerElement],
	);

	store.useSyncedValue('closeDelay', () => closeDelay);

	const rootDisabled = $derived(store.useState('disabled'));
	const parentDisabled = $derived(parentMenuStore.useState('disabled'));

	const disabled = $derived(disabledProp || rootDisabled || parentDisabled);

	if (process.env.NODE_ENV !== 'production') {
		// Base UI checks after every render; here it re-checks when `disabled` changes.
		$effect(() => {
			const isDisabled = disabled;
			const element = triggerElementRef.current;
			if (element && isElementDisabled(element) && !isDisabled) {
				warn(
					'A disabled element was detected on <Menu.SubmenuTrigger>. To properly disable the trigger, use the `disabled` prop on the component instead of setting it on the rendered element.',
				);
			}
		});
	}

	const itemProps = $derived(parentMenuStore.useState('itemProps'));
	const highlighted = $derived(parentMenuStore.useState('isActive', listItem.index));

	const itemMetadata = $derived.by(() => {
		const index = listItem.index;
		return {
			type: 'submenu-trigger' as const,
			setActive(event: MouseEvent) {
				if (parentMenuStore.select('highlightItemOnHover')) {
					parentMenuStore.setActiveIndex(index, REASONS.pointer, event);
				}
			},
		};
	});

	const menuItem = useMenuItem(() => ({
		closeOnClick: false,
		disabled,
		highlighted,
		id: thisTriggerId,
		store,
		typingRef: parentMenuStore.context.typingRef,
		nativeButton,
		itemMetadata,
		nodeId: menuPositionerContext?.context.nodeId,
	}));

	const hoverEnabled = $derived(store.useState('hoverEnabled'));

	const hoverProps = useHoverReferenceInteraction(
		() => floatingRootContext,
		() => ({
			enabled: hoverEnabled && openOnHover && !disabled,
			handleClose: safePolygon({ blockPointerEvents: true }),
			mouseOnly: true,
			move: true,
			restMs: delay,
			delay: { open: delay, close: closeDelay },
			shouldOpen: delay > 0 ? () => parentMenuStore.select('allowMouseEnter') : undefined,
			triggerElementRef,
			externalTree: floatingTreeRoot,
			isClosing: () => store.select('transitionStatus') === 'ending',
			// Chrome can drop the trigger's `mouseleave` during a fast pointer sweep,
			// leaving a stale submenu open (see #5152), so cancel from `mouseout` too.
			guardStaleOpen: true,
		}),
	);

	const click = useClick(
		() => floatingRootContext,
		() => ({
			enabled: !disabled,
			event: 'mousedown',
			// Without toggling, TalkBack users cannot close the submenu to reach the next parent menu
			// item. Toggling applies to touch and keyboard activation. In hover mode, mouse presses
			// are ignored and the first activation after hover-opening keeps the submenu open.
			toggle: true,
			ignoreMouse: openOnHover,
			stickIfOpen: openOnHover,
		}),
	);

	const rootTriggerProps = $derived.by(() => {
		const { id: _id, ...rest } = store.useState('triggerProps', true) as Record<string, unknown>;
		return rest;
	});

	const state: MenuSubmenuTriggerState = $derived({ disabled, highlighted, open });

	const openMethod = $derived(store.useState('openMethod'));
	const lastOpenChangeReason = $derived(store.useState('lastOpenChangeReason'));
	// Arrow keys open the submenu through list navigation without dispatching a click, so
	// `openMethod` stays null there; Enter and Space do dispatch one and report `keyboard`.
	const openedByKeyboard = $derived(
		lastOpenChangeReason === REASONS.listNavigation || openMethod === 'keyboard',
	);
	const shouldOmitExpanded = $derived(open && openedByKeyboard && platform.screenReader.voiceOver);
	const submenuKeyDownProps = $derived(
		submenuRootContext?.onTriggerKeyDown
			? { onkeydown: submenuRootContext.onTriggerKeyDown }
			: undefined,
	);

	const triggerProps = $derived(
		mergeProps(
			click.reference ?? EMPTY_OBJECT,
			hoverProps() ?? EMPTY_OBJECT,
			rootTriggerProps,
			// MenuFilterSubmenuRoot overrides the generic trigger handler because entry and exit
			// depend on both the parent and child menu orientations.
			submenuKeyDownProps,
			itemProps,
			// VoiceOver announces the trigger's expanded state change instead of the submenu item
			// focus moves to a moment later. Dropping the state while open avoids that;
			// `aria-haspopup` still conveys that the item opens a submenu.
			shouldOmitExpanded ? VOICE_OVER_EXPANDED_PROPS : undefined,
			{
				'aria-controls': popupId,
				// A virtually focused parent keeps real focus on its input, so the trigger must stay out
				// of the tab order.
				tabindex: context.parentVirtualFocus || !(open || highlighted) ? -1 : 0,
				onfocusin(event: FocusEvent) {
					// Close when focus returns through the submenu's guard to its trigger. Direct focus
					// from a submenu item, such as on hover, leaves the submenu open.
					if (store.select('open') && focusReturnedThroughGuard) {
						focusReturnedThroughGuard = false;
						store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
					}
				},
				onfocusout() {
					if (highlighted) {
						parentMenuStore.setActiveIndex(null, REASONS.none);
					}
				},
			},
			// A filterable menu's trigger props, merged under the consumer's as Base UI does.
			filterItem.props,
			elementProps,
			// `getItemProps` stays last so `useButton` keeps gating consumer handlers while disabled.
			menuItem.getItemProps,
		),
	);
</script>

{#if filterItem.visible}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[
			listItem.ref,
			menuItem.itemRef,
			registerTrigger,
			handleTriggerElementRef,
			filterItem.ref,
		]}
		stateAttributesMapping={triggerOpenStateMapping}
		props={triggerProps}
		{children}
	/>
{/if}
