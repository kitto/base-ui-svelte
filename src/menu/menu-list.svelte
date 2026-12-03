<!--
	Ported from mui/base-ui packages/react/src/menu/list/MenuList.tsx @ v1.9.0 (`MenuList` and
	`MenuListPlain`) and packages/react/src/menu/filter-root/MenuFilterList.tsx @ v1.9.0.
	A container for the menu items that takes the `menu` role from the popup. In a filterable menu it
	also forwards keys that land on it to the input. Renders a `<div>` element.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import { relayNestedPopupEvents } from '../base/react/internals/portalEventRelay.js';
	import { isHTMLElement } from '@floating-ui/utils/dom';
	import { ownerDocument } from '../base/utils/owner.js';
	import { activeElement, contains, getTarget } from '../base/utils/shadowDom.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useMenuFilterImpl } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import { useMenuFilterKeyDown } from '../base/react/menu/filter-root/useMenuFilterKeyDown.svelte.js';
	import { moveHighlightFrom } from '../base/react/menu/filter-root/moveHighlightFrom.js';
	import { isMainOrientationKey } from '../base/react/floating-ui-react/hooks/useListNavigation.svelte.js';
	import { useCompositeListContext } from '../base/react/internals/composite/list/CompositeListContext.svelte.js';
	import {
		useFilterDropdownItemContext,
		useFilterDropdownRootContext,
		useFilterDropdownValueContext,
	} from '../base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
	import FilterDropdownList from '../base/react/filter-dropdown/FilterDropdownList.svelte';
	import { refocusOwner } from '../base/react/filter-dropdown/refocusOwner.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { resolvePopupLabel } from '../base/react/internals/resolvePopupLabel.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuListProps, MenuListState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: MenuListProps = $props();

	const uid = $props.id();
	const rootContext = useMenuRootContext();
	const { store } = rootContext;
	const direction = useDirection();

	const filterable = useMenuFilterImpl() !== null;

	const state: MenuListState = {};

	const labelProps = $derived({
		'aria-label': elementProps['aria-label'] as string | undefined,
		'aria-labelledby': elementProps['aria-labelledby'] as string | undefined,
	});

	// --- Plain list ---

	const activeTriggerId = $derived(store.useState('activeTriggerId'));
	const activeTriggerElement = $derived(store.useState('activeTriggerElement'));
	const setListElement = store.useStateSetter('listElement');

	const id = $derived(useBaseUiId(idProp, uid));

	// The trigger reads `aria-controls` off the stored element, which an id change alone leaves in
	// place, so subscribers are told to read it again. Mounting publishes the element itself.
	let renderedId: string | undefined;
	useIsoLayoutEffect(
		() => {
			if (filterable) {
				return;
			}
			if (renderedId !== undefined && renderedId !== id) {
				store.notifyAll();
			}
			renderedId = id;
		},
		() => [id],
	);

	const plainProps = $derived(
		mergeProps(
			{
				id,
				role: 'menu',
				// The popup focuses the list on a pointer open in place of itself.
				tabindex: -1,
				// `menu` is implicitly vertical, so only the non-default value needs to be rendered.
				'aria-orientation': rootContext.orientation === 'horizontal' ? 'horizontal' : undefined,
				'aria-labelledby': resolvePopupLabel(labelProps, activeTriggerElement, activeTriggerId),
			},
			elementProps,
		),
	);

	// --- Filterable list (`MenuFilterList`) ---

	const filterContext = filterable ? useFilterDropdownRootContext() : null;
	const filterItemContext = filterable ? useFilterDropdownItemContext() : null;
	const value = useFilterDropdownValueContext();
	const handleInputKeyDown = filterable ? useMenuFilterKeyDown(() => value.current !== '') : null;
	const { subscribeMapChange } = useCompositeListContext();

	function handleKeyDown(event: KeyboardEvent) {
		const owner = filterContext!.focusOwnerRef.current;
		const target = getTarget(event) as Element;
		const ownerFocused = owner != null && activeElement(ownerDocument(owner)) === owner;
		const fromNestedPopup = !contains(event.currentTarget as Element, target);
		const orientation = rootContext.orientation;
		// Keys the input forwards to its highlighted item arrive here while the input still holds
		// focus, and a nested popup's keys can arrive from outside the list.
		if (owner == null || ownerFocused || fromNestedPopup) {
			if (
				event.which !== 229 &&
				!event.shiftKey &&
				!event.ctrlKey &&
				!event.metaKey &&
				!event.altKey &&
				isMainOrientationKey(event.key, orientation)
			) {
				// Keep main-axis keys from reaching this popup's own list navigation, which lost its
				// place while the nested popup held focus. A plain submenu that closes on the key hands
				// focus back and lets it through, so move on from its trigger as a plain parent would.
				event.stopPropagation();
				const trigger = fromNestedPopup && ownerFocused ? getNestedPopupTrigger(target) : undefined;
				if (trigger) {
					moveHighlightFrom(store, trigger, event, {
						orientation,
						rtl: direction() === 'rtl',
						loopFocus: rootContext.loopFocus,
						allowEscape: rootContext.allowEscape,
					});
				}
			}
			return;
		}

		// An item that already acted on the key (Enter and Space activate it) keeps it.
		if (event.defaultPrevented) {
			return;
		}

		// Real focus can land inside the list while the input still owns the keyboard: a scrollbar
		// press focuses the list itself, and a screen reader following `aria-activedescendant`
		// focuses the highlighted item. Hand focus back and route the key as the input would.
		refocusOwner(owner);
		handleInputKeyDown!(event);
	}

	// The item whose `aria-controls` popup holds `target`. The popup sits in the target's root or
	// in one of its hosts' roots: a shadow root when it's portaled into one, and an outer root when
	// focus is in a shadow tree inside the popup.
	function getNestedPopupTrigger(target: Element) {
		const roots: (Document | ShadowRoot)[] = [];
		let node: Node | null = target;
		while (node) {
			const root = node.getRootNode() as Document | ShadowRoot;
			roots.push(root);
			node = 'host' in root ? root.host : null;
		}
		return filterItemContext!.listRef.current.find((item): item is HTMLElement => {
			const popupId = item?.getAttribute('aria-controls');
			return (
				popupId != null &&
				isHTMLElement(item) &&
				roots.some((root) => contains(root.getElementById(popupId), target))
			);
		});
	}

	// `null` distinguishes the initial registration from a list emptied by filtering.
	let previousItems: readonly (HTMLElement | null)[] | null = null;

	// CompositeList notifies subscribers before its `onMapChange`, so the positioner reports the
	// highlight against the settled registry only after the items change has been resolved here.
	function handleItemMapChange() {
		const items = [...filterItemContext!.listRef.current];
		const previous = previousItems;
		const changed =
			previous === null ||
			previous.length !== items.length ||
			items.some((item, index) => item !== previous[index]);

		if (changed && previous !== null) {
			filterContext!.onItemsChange(previous);
		}
		previousItems = items;
	}

	if (filterable) {
		$effect(() => subscribeMapChange(handleItemMapChange));
	}

	const filterListProps = $derived(
		filterable
			? mergeProps(
					{
						role: 'menu',
						'aria-labelledby': resolvePopupLabel(
							labelProps,
							null,
							filterContext!.triggerId ?? null,
						),
						'aria-orientation': rootContext.orientation === 'horizontal' ? 'horizontal' : undefined,
						onkeydown: handleKeyDown,
					},
					elementProps,
				)
			: undefined,
	);

	// A nested popup's keys reach this list's handler, as React's portals bubble them through the
	// component tree.
	const relayKey = createAttachmentKey();
	const relayNestedEvents = relayNestedPopupEvents(['keydown'], () => ({
		keydown: filterListProps?.onkeydown as ((event: Event) => void) | undefined,
	}));
</script>

{#if filterable}
	<FilterDropdownList
		{...filterListProps}
		{...{ [relayKey]: relayNestedEvents }}
		{render}
		class={className}
		{style}
		id={idProp}
		bind:ref
		{children}
	/>
{:else}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[setListElement]}
		props={plainProps}
		{children}
	/>
{/if}
