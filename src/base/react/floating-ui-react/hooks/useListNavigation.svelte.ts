// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useListNavigation.ts @ v1.9.0
// Svelte: props come through a getter. Effects keep Base UI's dependency lists. Handlers read the
// latest props when they run; deferred work reads refs. Events are native, so `event.nativeEvent`
// is `event`, and handler names are lowercase. React's bubbling `onFocus` is `onfocusin`.
// Call during component init.
import { untrack } from 'svelte';
import { isHTMLElement } from '@floating-ui/utils/dom';
import { useAnimationFrame } from '../../../utils/useAnimationFrame.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { ownerDocument } from '../../../utils/owner.js';
import { useValueAsRef } from '../../../utils/useValueAsRef.svelte.js';
import { platform } from '../../../utils/platform/index.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import {
	useFloatingParentNodeId,
	useFloatingTreeGetter,
} from '../components/FloatingTree.svelte.js';
import type { FloatingTreeStore } from '../components/FloatingTreeStore.js';
import type { ElementProps, FloatingRootContext } from '../types.js';
import {
	getMaxListIndex,
	getMinListIndex,
	getNextListIndex,
	isIndexOutOfListBounds,
} from '../utils/composite.js';
import type { gridNavigation } from './gridNavigation.js';
import { ARROW_DOWN, ARROW_LEFT, ARROW_RIGHT, ARROW_UP } from '../utils/constants.js';
import {
	activeElement,
	contains,
	getFloatingFocusElement,
	getTarget,
	isTypeableCombobox,
	isTypeableElement,
} from '../utils/element.js';
import { enqueueFocus } from '../utils/enqueueFocus.js';
import { isVirtualClick, isVirtualPointerEvent, stopEvent } from '../utils/event.js';

// WebKit fires zero-delta `mousemove`/`pointermove` events when the list scrolls
// beneath a stationary pointer, moving the highlight during keyboard navigation.
// https://github.com/mui/base-ui/issues/4002
function isStationaryWebKitPointer(event: MouseEvent | PointerEvent) {
	return platform.engine.webkit && event.movementX === 0 && event.movementY === 0;
}

function doSwitch(
	orientation: UseListNavigationProps['orientation'],
	vertical: boolean,
	horizontal: boolean,
) {
	switch (orientation) {
		case 'vertical':
			return vertical;
		case 'horizontal':
			return horizontal;
		default:
			return vertical || horizontal;
	}
}

export function isMainOrientationKey(
	key: string,
	orientation: UseListNavigationProps['orientation'],
) {
	const vertical = key === ARROW_UP || key === ARROW_DOWN;
	const horizontal = key === ARROW_LEFT || key === ARROW_RIGHT;
	return doSwitch(orientation, vertical, horizontal);
}

export function isMainOrientationToEndKey(
	key: string,
	orientation: UseListNavigationProps['orientation'],
	rtl: boolean,
) {
	const vertical = key === ARROW_DOWN;
	const horizontal = rtl ? key === ARROW_LEFT : key === ARROW_RIGHT;
	return (
		doSwitch(orientation, vertical, horizontal) || key === 'Enter' || key === ' ' || key === ''
	);
}

export function isCrossOrientationOpenKey(
	key: string,
	orientation: UseListNavigationProps['orientation'],
	rtl: boolean,
) {
	const vertical = rtl ? key === ARROW_LEFT : key === ARROW_RIGHT;
	const horizontal = key === ARROW_DOWN;
	return doSwitch(orientation, vertical, horizontal);
}

export function isCrossOrientationCloseKey(
	key: string,
	orientation: UseListNavigationProps['orientation'],
	rtl: boolean,
	grid: boolean,
) {
	const vertical = rtl ? key === ARROW_RIGHT : key === ARROW_LEFT;
	const horizontal = key === ARROW_UP;
	if (orientation === 'both' || (orientation === 'horizontal' && grid)) {
		return key === 'Escape';
	}
	return doSwitch(orientation, vertical, horizontal);
}

export interface UseListNavigationProps {
	/**
	 * A ref that holds an array of list items.
	 * @default empty list
	 */
	listRef: { current: Array<HTMLElement | null> };
	/**
	 * The index of the currently active (focused or highlighted) item, which may
	 * or may not be selected.
	 * @default null
	 */
	activeIndex: number | null;
	/**
	 * A callback that is called when the user navigates to a new active item,
	 * passed in a new `activeIndex`.
	 */
	onNavigate?: ((activeIndex: number | null, event: Event | undefined) => void) | undefined;
	/**
	 * Whether the Hook is enabled, including all internal Effects and event
	 * handlers.
	 * @default true
	 */
	enabled?: boolean | undefined;
	/**
	 * The currently selected item index, which may or may not be active.
	 * @default null
	 */
	selectedIndex?: number | null | undefined;
	/**
	 * Whether to focus the item upon opening the floating element. 'auto' infers
	 * what to do based on the input type (keyboard vs. pointer), while a boolean
	 * value will force the value.
	 * @default 'auto'
	 */
	focusItemOnOpen?: boolean | 'auto' | undefined;
	/**
	 * Whether hovering an item synchronizes the focus.
	 * @default true
	 */
	focusItemOnHover?: boolean | undefined;
	/**
	 * Whether pressing an arrow key on the navigation's main axis opens the
	 * floating element.
	 * @default true
	 */
	openOnArrowKeyDown?: boolean | undefined;
	/**
	 * By default elements with either a `disabled` or `aria-disabled` attribute
	 * are skipped in the list navigation — however, this requires the items to
	 * be rendered.
	 * This prop allows you to manually specify indices which should be disabled,
	 * overriding the default logic.
	 * For Windows-style select popups, where the menu does not open when
	 * navigating via arrow keys, specify an empty array.
	 * @default undefined
	 */
	disabledIndices?: ReadonlyArray<number> | ((index: number) => boolean) | undefined;
	/**
	 * Determines whether focus can escape the list, such that nothing is selected
	 * after navigating beyond the boundary of the list. In some
	 * autocomplete/combobox components, this may be desired, as screen
	 * readers will return to the input.
	 * `loopFocus` must be `true`.
	 * @default false
	 */
	allowEscape?: boolean | undefined;
	/**
	 * Determines whether focus should loop around when navigating past the first
	 * or last item.
	 * @default false
	 */
	loopFocus?: boolean | undefined;
	/**
	 * If the list is nested within another one (e.g. a nested submenu), the
	 * navigation semantics change.
	 * @default false
	 */
	nested?: boolean | undefined;
	/**
	 * Allows to specify the orientation of the parent list, which is used to
	 * determine the direction of the navigation.
	 * This is useful when list navigation is used within a Composite,
	 * as the hook can't determine the orientation of the parent list automatically.
	 */
	parentOrientation?: UseListNavigationProps['orientation'] | undefined;
	/**
	 * Whether the direction of the floating element's navigation is in RTL
	 * layout.
	 * @default false
	 */
	rtl?: boolean | undefined;
	/**
	 * Whether the focus is virtual (using `aria-activedescendant`).
	 * Use this if you need focus to remain on the reference element
	 * (such as an input), but allow arrow keys to navigate list items.
	 * This is common in autocomplete listbox components.
	 * Your virtually-focused list items must have a unique `id` set on them.
	 * @default false
	 */
	virtual?: boolean | undefined;
	/**
	 * The orientation in which navigation occurs.
	 * @default 'vertical'
	 */
	orientation?: 'vertical' | 'horizontal' | 'both' | undefined;
	/**
	 * The orientation used to open the list from its trigger.
	 * @default orientation
	 */
	triggerOrientation?: 'vertical' | 'horizontal' | 'both' | undefined;
	/**
	 * The id of the root component.
	 */
	id?: string | undefined;
	/**
	 * Whether to clear the active index when the pointer leaves an item.
	 * @default true
	 */
	resetOnPointerLeave?: boolean | undefined;
	/**
	 * External FloatingTree to use when the one provided by context can't be used.
	 */
	externalTree?: FloatingTreeStore | undefined;
	/**
	 * Focus target used when a nested list returns to a virtually focused parent.
	 */
	nestedReturnFocusRef?: { current: HTMLElement | null } | undefined;
	/**
	 * Computes two-dimensional list navigation for grid-capable consumers.
	 */
	grid?: typeof gridNavigation | null | undefined;
}

function resolveProps(props: UseListNavigationProps) {
	const orientation = props.orientation ?? 'vertical';
	return {
		listRef: props.listRef,
		activeIndex: props.activeIndex,
		onNavigateProp: props.onNavigate ?? (() => {}),
		enabled: props.enabled ?? true,
		selectedIndex: props.selectedIndex ?? null,
		allowEscape: props.allowEscape ?? false,
		loopFocus: props.loopFocus ?? false,
		nested: props.nested ?? false,
		rtl: props.rtl ?? false,
		virtual: props.virtual ?? false,
		focusItemOnOpen: props.focusItemOnOpen ?? 'auto',
		focusItemOnHover: props.focusItemOnHover ?? true,
		openOnArrowKeyDown: props.openOnArrowKeyDown ?? true,
		disabledIndices: props.disabledIndices,
		orientation,
		triggerOrientation: props.triggerOrientation ?? orientation,
		parentOrientation: props.parentOrientation,
		id: props.id,
		resetOnPointerLeave: props.resetOnPointerLeave ?? true,
		externalTree: props.externalTree,
		nestedReturnFocusRef: props.nestedReturnFocusRef,
		navigateGrid: props.grid,
	};
}

/**
 * Adds arrow key-based navigation of a list of items, either using real DOM
 * focus or virtual focus.
 * @see https://floating-ui.com/docs/useListNavigation
 */
export function useListNavigation(
	store: FloatingRootContext,
	getProps: () => UseListNavigationProps,
): ElementProps {
	const props = $derived(resolveProps(getProps()));

	if (process.env.NODE_ENV !== 'production') {
		const initial = untrack(() => props);
		if (initial.allowEscape) {
			if (!initial.loopFocus) {
				console.warn('`useListNavigation` looping must be enabled to allow escaping.');
			}

			if (!initial.virtual) {
				console.warn('`useListNavigation` must be virtual to allow escaping.');
			}
		}

		if (initial.orientation === 'vertical' && initial.navigateGrid != null) {
			console.warn(
				'In grid list navigation mode, the `orientation` should',
				'be either "horizontal" or "both".',
			);
		}
	}

	const open = $derived(store.useState('open'));
	const floatingElement = $derived(store.useState('floatingElement'));
	const domReferenceElement = $derived(store.useState('domReferenceElement'));

	const dataRef = store.context.dataRef;

	const floatingFocusElement = $derived(getFloatingFocusElement(floatingElement));
	const typeableComboboxReference = $derived(isTypeableCombobox(domReferenceElement));

	const floatingFocusElementRef = useValueAsRef(() => floatingFocusElement);

	const parentId = useFloatingParentNodeId();
	const getTree = useFloatingTreeGetter(() => props.externalTree);
	// State, not a derived: cleanups and late callbacks still read the last tree after unmount,
	// as React closures do.
	let tree = $state.raw(untrack(getTree));
	$effect.pre(() => {
		tree = getTree();
	});

	const focusItemOnOpenRef = { current: untrack(() => props.focusItemOnOpen) };
	const indexRef = { current: untrack(() => props.selectedIndex) ?? -1 };
	const keyRef: { current: null | string } = { current: null };
	const isPointerModalityRef = { current: true };

	// Reads the latest commit's props from a mirror, so it also works from a teardown.
	const latestProps = useValueAsRef(() => props);
	function onNavigate(event?: Event) {
		latestProps.current.onNavigateProp(indexRef.current === -1 ? null : indexRef.current, event);
	}

	const previousMountedRef = { current: !!untrack(() => floatingElement) };
	const previousOpenRef = { current: untrack(() => open) };
	const forceSyncFocusRef = { current: false };
	const forceScrollIntoViewRef = { current: false };
	const cancelQueuedFocusRef: { current: (() => void) | null } = { current: null };

	const disabledIndicesRef = useValueAsRef(() => props.disabledIndices);
	const latestOpenRef = useValueAsRef(() => open);
	const selectedIndexRef = useValueAsRef(() => props.selectedIndex);
	const resetOnPointerLeaveRef = useValueAsRef(() => props.resetOnPointerLeave);

	const focusFrame = useAnimationFrame();
	const waitForListPopulatedFrame = useAnimationFrame();

	function focusItem() {
		const { virtual, listRef } = latestProps.current;
		// Synchronous navigation must also supersede any deferred focus from an earlier update.
		focusFrame.cancel();

		function runFocus(element: HTMLElement) {
			if (!virtual) {
				cancelQueuedFocusRef.current = enqueueFocus(element, {
					sync: forceSyncFocusRef.current,
					preventScroll: true,
				});
			}
		}

		const initialItem = listRef.current[indexRef.current];
		const forceScrollIntoView = forceScrollIntoViewRef.current;

		if (initialItem) {
			runFocus(initialItem);
		}

		const scheduler = forceSyncFocusRef.current
			? (callback: () => void) => callback()
			: (callback: () => void) => focusFrame.request(callback);

		scheduler(() => {
			const waitedItem = listRef.current[indexRef.current] || initialItem;

			if (!waitedItem) {
				return;
			}

			if (!initialItem) {
				runFocus(waitedItem);
			}

			const shouldScrollIntoView = forceScrollIntoView || !isPointerModalityRef.current;

			if (shouldScrollIntoView) {
				// JSDOM doesn't support `.scrollIntoView()` but it's widely supported
				// by all browsers.
				waitedItem.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
			}
		});
	}

	useIsoLayoutEffect(
		() => {
			dataRef.current.orientation = props.orientation;
		},
		() => [dataRef, props.orientation],
	);

	useIsoLayoutEffect(
		() => {
			if (!open) {
				keyRef.current = null;
			}
			// Explicit values can change with the opening interaction. Keep an inferred 'auto' value
			// from the trigger event, but apply a boolean before the initial highlight is synchronized.
			if (!open || props.focusItemOnOpen !== 'auto') {
				focusItemOnOpenRef.current = props.focusItemOnOpen;
			}
		},
		() => [open, props.focusItemOnOpen],
	);

	// Sync `selectedIndex` to be the `activeIndex` upon opening the floating
	// element. Also, reset `activeIndex` upon closing the floating element.
	useIsoLayoutEffect(
		() => {
			const { enabled, selectedIndex } = props;
			if (!enabled) {
				return;
			}

			if (open && floatingElement) {
				indexRef.current = selectedIndex ?? -1;
				if (focusItemOnOpenRef.current && selectedIndex != null) {
					// Regardless of the pointer modality, we want to ensure the selected
					// item comes into view when the floating element is opened.
					forceScrollIntoViewRef.current = true;
					onNavigate();
				}
			} else if (previousMountedRef.current) {
				// Reset the active index when the list is no longer open and mounted (closing or
				// unmounting).
				indexRef.current = -1;
				onNavigate();
			}
		},
		() => [props.enabled, open, floatingElement, props.selectedIndex],
	);

	// Sync `activeIndex` to be the focused item while the floating element is
	// open.
	useIsoLayoutEffect(
		() => {
			const { enabled, activeIndex, listRef, triggerOrientation, rtl, nested } = props;
			if (!enabled) {
				return;
			}
			if (!open) {
				forceSyncFocusRef.current = false;
				return;
			}
			if (!floatingElement) {
				return;
			}

			if (activeIndex == null) {
				forceSyncFocusRef.current = false;

				if (selectedIndexRef.current != null) {
					return;
				}

				// Reset while the floating element was open (e.g. the list changed).
				if (previousMountedRef.current) {
					indexRef.current = -1;
					focusItem();
				}

				// Initial sync.
				if (
					(!previousOpenRef.current || !previousMountedRef.current) &&
					focusItemOnOpenRef.current &&
					(keyRef.current != null ||
						(focusItemOnOpenRef.current === true && keyRef.current == null))
				) {
					let runs = 0;
					const waitForListPopulated = () => {
						// PORT: a portal's content is a separate Svelte root that updates after this
						// effect, so on the first try an item can still sit in a positioner that is about
						// to drop `hidden`, and reads as disabled. React commits that DOM before layout
						// effects run. Treat a list with no visible item yet like an unpopulated one and
						// retry; after the retries the original out-of-range result still applies.
						if (
							listRef.current[0] == null ||
							(runs < 2 && isIndexOutOfListBounds(listRef.current, getMinListIndex(listRef)))
						) {
							// Avoid letting the browser paint if possible on the first try,
							// otherwise use rAF. Don't try more than twice, since something
							// is wrong otherwise.
							if (runs < 2) {
								const scheduler = runs
									? (callback: () => void) => waitForListPopulatedFrame.request(callback)
									: queueMicrotask;
								scheduler(waitForListPopulated);
							}
							runs += 1;
						} else {
							// Initially focus the first non-disabled item. `disabledIndices` is deliberately
							// omitted here so attribute-disabled items (`disabled`/`aria-disabled`) are skipped
							// on open even when the consumer passes an empty `disabledIndices` array. Passing it
							// would regress that behavior (see mui/base-ui#2604).
							// The key came from the trigger, so it is read on the trigger's orientation.
							indexRef.current =
								keyRef.current == null ||
								isMainOrientationToEndKey(keyRef.current, triggerOrientation, rtl) ||
								nested
									? getMinListIndex(listRef)
									: getMaxListIndex(listRef);
							keyRef.current = null;
							onNavigate();
						}
					};

					waitForListPopulated();
				}
			} else if (!isIndexOutOfListBounds(listRef.current, activeIndex)) {
				indexRef.current = activeIndex;
				focusItem();
				forceScrollIntoViewRef.current = false;
			}
		},
		() => [
			props.enabled,
			open,
			floatingElement,
			props.activeIndex,
			props.nested,
			props.listRef,
			props.triggerOrientation,
			props.rtl,
		],
	);

	// Ensure the parent floating element has focus when a nested child closes
	// to allow arrow key navigation to work after the pointer leaves the child.
	useIsoLayoutEffect(
		() => {
			if (
				!props.enabled ||
				floatingElement ||
				!tree ||
				props.virtual ||
				!previousMountedRef.current
			) {
				return;
			}

			const nodes = tree.nodesRef.current;
			const parent = nodes.find((node) => node.id === parentId)?.context?.elements.floating;
			// `floatingElement` is null here (see the guard above), so resolve the owner document from
			// an in-DOM element for realm-safety (shadow DOM/iframes): the reference element, falling
			// back to the parent floating element when the reference is virtual.
			const activeEl = activeElement(ownerDocument(domReferenceElement ?? parent ?? null));
			const treeContainsActiveEl = nodes.some(
				(node) => node.context && contains(node.context.elements.floating, activeEl),
			);

			if (parent && !treeContainsActiveEl && isPointerModalityRef.current) {
				parent.focus({ preventScroll: true });
			}
		},
		() => [props.enabled, floatingElement, domReferenceElement, tree, parentId, props.virtual],
	);

	// Runs after every update that changes what the effects above read.
	useIsoLayoutEffect(() => {
		previousOpenRef.current = open;
		previousMountedRef.current = !!floatingElement;
	});

	function syncCurrentTarget(event: Event) {
		if (!latestOpenRef.current) {
			return;
		}

		const { listRef, activeIndex } = latestProps.current;
		const index = listRef.current.indexOf(event.currentTarget as HTMLElement);
		if (index !== -1 && (indexRef.current !== index || activeIndex !== index)) {
			indexRef.current = index;
			onNavigate(event);
		}
	}

	function getParentOrientation() {
		return (
			latestProps.current.parentOrientation ??
			(tree?.nodesRef.current.find((node) => node.id === parentId)?.context?.dataRef?.current
				.orientation as UseListNavigationProps['orientation'])
		);
	}

	function getMinEnabledIndex() {
		return getMinListIndex(latestProps.current.listRef, disabledIndicesRef.current);
	}

	function commonOnKeyDown(event: KeyboardEvent) {
		const {
			nested,
			orientation,
			rtl,
			activeIndex,
			listRef,
			disabledIndices,
			navigateGrid,
			loopFocus,
			virtual,
			allowEscape,
			nestedReturnFocusRef,
		} = latestProps.current;
		const currentTarget = event.currentTarget as HTMLElement;
		isPointerModalityRef.current = false;
		forceSyncFocusRef.current = true;

		// When composing a character, Chrome fires ArrowDown twice. Firefox/Safari
		// don't appear to suffer from this. `event.isComposing` is avoided due to
		// Safari not supporting it properly (although it's not needed in the first
		// place for Safari, just avoiding any possible issues).
		if (event.which === 229) {
			return;
		}

		// If the floating element is animating out, ignore navigation. Otherwise,
		// the `activeIndex` gets set to 0 despite not being open so the next time
		// the user ArrowDowns, the first item won't be focused.
		if (!latestOpenRef.current && currentTarget === floatingFocusElementRef.current) {
			return;
		}

		if (nested && isCrossOrientationCloseKey(event.key, orientation, rtl, navigateGrid != null)) {
			// If the nested list's close key is also the parent navigation key,
			// let the parent navigate. Otherwise, stop propagating the event.
			if (!isMainOrientationKey(event.key, getParentOrientation())) {
				stopEvent(event);
			}

			store.setOpen(false, createChangeEventDetails(REASONS.listNavigation, event));

			const returnElement = nestedReturnFocusRef?.current ?? domReferenceElement;
			if (isHTMLElement(returnElement)) {
				returnElement.focus();
			}

			return;
		}

		// The consumer owns `activeIndex` and may decline a navigation this hook proposed, such as a
		// virtual list keeping its highlight when the reference is refocused. Declining produces no
		// re-render, so reconcile here: otherwise the cursor drifts from the rendered highlight and
		// this key moves from the wrong position.
		if (
			activeIndex != null &&
			activeIndex !== indexRef.current &&
			!isIndexOutOfListBounds(listRef.current, activeIndex)
		) {
			indexRef.current = activeIndex;
		}

		const currentIndex = indexRef.current;
		const minIndex = getMinListIndex(listRef, disabledIndices);
		const maxIndex = getMaxListIndex(listRef, disabledIndices);

		if (!typeableComboboxReference) {
			if (event.key === 'Home') {
				stopEvent(event);
				indexRef.current = minIndex;
				onNavigate(event);
			}

			if (event.key === 'End') {
				stopEvent(event);
				indexRef.current = maxIndex;
				onNavigate(event);
			}
		}

		// Grid navigation is injected by grid-capable consumers so non-grid
		// consumers (menu, select) tree-shake the grid helpers out.
		if (navigateGrid != null) {
			const index = navigateGrid(
				event,
				indexRef.current,
				listRef,
				orientation,
				loopFocus,
				rtl,
				disabledIndices,
				minIndex,
				maxIndex,
			);

			// The grid navigator returns the unchanged index for keys it does not handle, and
			// reporting that as a navigation would re-emit the current highlight on every keydown.
			if (index != null && index !== indexRef.current) {
				indexRef.current = index;
				onNavigate(event);
			}

			if (orientation === 'both') {
				return;
			}
		}

		if (isMainOrientationKey(event.key, orientation)) {
			stopEvent(event);

			// Reset the index if no item is focused. Focus can also rest on a container inside the
			// popup, such as a list that holds the `menu` role. Keys bubbling from a portaled nested
			// popup are not in this popup's DOM, so they navigate from the current index.
			const focusedElement = activeElement(currentTarget.ownerDocument);
			if (
				latestOpenRef.current &&
				!virtual &&
				contains(currentTarget, focusedElement) &&
				!listRef.current.some((item) => item != null && contains(item, focusedElement))
			) {
				indexRef.current = isMainOrientationToEndKey(event.key, orientation, rtl)
					? minIndex
					: maxIndex;
				onNavigate(event);
				// The boundary item may already be highlighted, so `activeIndex` won't change and the
				// effect that moves focus to the highlighted item won't run.
				if (activeIndex === indexRef.current) {
					focusItem();
				}
				return;
			}

			const { index, wrapped } = getNextListIndex(listRef.current, currentIndex, {
				decrement: !isMainOrientationToEndKey(event.key, orientation, rtl),
				loopFocus,
				allowEscape,
				disabledIndices,
				minIndex,
				maxIndex,
			});
			if (wrapped) {
				// Give time for virtualizers to update the listRef.
				forceSyncFocusRef.current = false;
			}
			indexRef.current = index;

			onNavigate(event);
		}
	}

	const item: ElementProps['item'] = {
		onfocusin(event: FocusEvent) {
			forceSyncFocusRef.current = true;
			syncCurrentTarget(event);
		},
		onclick(event: MouseEvent) {
			// Safari. Skipped under virtual focus, which must keep real focus on the reference.
			if (!latestProps.current.virtual) {
				(event.currentTarget as HTMLElement).focus({ preventScroll: true });
			}
		},
		onmousemove(event: MouseEvent) {
			if (isStationaryWebKitPointer(event)) {
				return;
			}
			forceSyncFocusRef.current = true;
			forceScrollIntoViewRef.current = false;
			if (latestProps.current.focusItemOnHover) {
				syncCurrentTarget(event);
			}
		},
		onpointerleave(event: PointerEvent) {
			if (
				!latestOpenRef.current ||
				!isPointerModalityRef.current ||
				event.pointerType === 'touch'
			) {
				return;
			}

			forceSyncFocusRef.current = true;

			const relatedTarget = event.relatedTarget as HTMLElement | null;
			const { focusItemOnHover, listRef, virtual } = latestProps.current;

			if (!focusItemOnHover || listRef.current.includes(relatedTarget)) {
				return;
			}

			if (!resetOnPointerLeaveRef.current) {
				return;
			}

			cancelQueuedFocusRef.current?.();
			cancelQueuedFocusRef.current = null;

			indexRef.current = -1;
			onNavigate(event);

			if (!virtual) {
				const floatingFocusEl = floatingFocusElementRef.current;
				const activeEl = activeElement(ownerDocument(floatingFocusEl));
				if (floatingFocusEl && contains(floatingFocusEl, activeEl)) {
					floatingFocusEl.focus({ preventScroll: true });
				}
			}
		},
	};

	const ariaActiveDescendantProp = $derived(
		props.virtual &&
			open &&
			props.activeIndex != null && {
				'aria-activedescendant': `${props.id}-${props.activeIndex}`,
			},
	);

	const floating: ElementProps['floating'] = $derived({
		...(!typeableComboboxReference ? ariaActiveDescendantProp : {}),
		onkeydown(event: KeyboardEvent) {
			const { virtual, nestedReturnFocusRef } = latestProps.current;
			// Close submenu on Shift+Tab
			if (event.key === 'Tab' && event.shiftKey && latestOpenRef.current && !virtual) {
				// If the event originated from within a nested element (e.g., a Dialog opened from
				// within the menu), don't close the menu. The nested element has its own focus
				// management and should handle the Tab key.
				const target = getTarget(event) as Element | null;
				if (target && !contains(floatingFocusElementRef.current, target)) {
					return;
				}

				stopEvent(event);
				const details = createChangeEventDetails(REASONS.focusOut, event);
				store.setOpen(false, details);

				const returnElement = nestedReturnFocusRef?.current ?? store.select('domReferenceElement');
				if (!details.isCanceled && isHTMLElement(returnElement)) {
					returnElement.focus();
				}

				return;
			}

			commonOnKeyDown(event);
		},
		onpointermove(event: PointerEvent) {
			if (isStationaryWebKitPointer(event)) {
				return;
			}
			isPointerModalityRef.current = true;
		},
	});

	function openOnNavigationKeyDown(event: KeyboardEvent) {
		store.setOpen(
			true,
			createChangeEventDetails(REASONS.listNavigation, event, event.currentTarget as HTMLElement),
		);
	}

	function checkVirtualMouse(event: MouseEvent) {
		const { focusItemOnOpen, virtual } = latestProps.current;
		if (focusItemOnOpen === 'auto' && isVirtualClick(event)) {
			focusItemOnOpenRef.current = !virtual;
		}
	}

	function checkVirtualPointer(event: PointerEvent) {
		const { focusItemOnOpen } = latestProps.current;
		// `pointerdown` fires first, reset the state then perform the checks.
		focusItemOnOpenRef.current = focusItemOnOpen;
		if (focusItemOnOpen === 'auto' && isVirtualPointerEvent(event)) {
			focusItemOnOpenRef.current = true;
		}
	}

	const trigger: ElementProps['trigger'] = {
		onkeydown(event: KeyboardEvent) {
			const { nested, orientation, triggerOrientation, rtl, virtual, openOnArrowKeyDown } =
				latestProps.current;
			// non-reactive open state
			const currentOpen = store.select('open');
			isPointerModalityRef.current = false;

			const isArrowKey = event.key.startsWith('Arrow');
			const isParentCrossOpenKey = isCrossOrientationOpenKey(
				event.key,
				getParentOrientation(),
				rtl,
			);
			const isMainKey = isMainOrientationKey(
				event.key,
				currentOpen ? orientation : triggerOrientation,
			);
			const isNavigationKey =
				(nested ? isParentCrossOpenKey : isMainKey) ||
				event.key === 'Enter' ||
				event.key.trim() === '';

			if (virtual && currentOpen && (!nested || isTypeableElement(event.currentTarget))) {
				return commonOnKeyDown(event);
			}

			// If a floating element should not open on arrow key down, avoid
			// setting `activeIndex` while it's closed.
			if (!currentOpen && !openOnArrowKeyDown && isArrowKey) {
				return undefined;
			}

			if (isNavigationKey) {
				const isParentMainKey = isMainOrientationKey(event.key, getParentOrientation());
				keyRef.current = nested && isParentMainKey ? null : event.key;
			}

			if (nested) {
				if (isParentCrossOpenKey) {
					stopEvent(event);

					if (currentOpen) {
						indexRef.current = getMinEnabledIndex();
						onNavigate(event);
						if (virtual) {
							floatingFocusElementRef.current?.focus();
						}
					} else {
						openOnNavigationKeyDown(event);
					}
				}

				return undefined;
			}

			if (isMainKey) {
				if (selectedIndexRef.current != null) {
					indexRef.current = selectedIndexRef.current;
				}

				stopEvent(event);

				if (!currentOpen && openOnArrowKeyDown) {
					openOnNavigationKeyDown(event);
				} else {
					commonOnKeyDown(event);
				}

				if (currentOpen) {
					onNavigate(event);
				}
			}

			return undefined;
		},
		onfocusin(event: FocusEvent) {
			if (event.target !== event.currentTarget) {
				return;
			}

			if (store.select('open') && !latestProps.current.virtual) {
				indexRef.current = -1;
				onNavigate(event);
			}
		},
		onpointerdown: checkVirtualPointer,
		onpointerenter: checkVirtualPointer,
		onmousedown: checkVirtualMouse,
		onclick: checkVirtualMouse,
	};

	const reference: ElementProps['reference'] = $derived({
		...ariaActiveDescendantProp,
		...trigger,
	});

	// A derived of its own, so readers of the props below don't re-run when other props change.
	const enabled = $derived(props.enabled);
	return {
		get reference() {
			return enabled ? reference : undefined;
		},
		get floating() {
			return enabled ? floating : undefined;
		},
		get item() {
			return enabled ? item : undefined;
		},
		get trigger() {
			return enabled ? trigger : undefined;
		},
	};
}
