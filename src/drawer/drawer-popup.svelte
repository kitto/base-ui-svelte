<!-- Ported from mui/base-ui packages/react/src/drawer/popup/DrawerPopup.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import * as DrawerBackdropCssVars from '../base/react/drawer/backdrop/DrawerBackdropCssVars.js';
	import * as DrawerPopupCssVars from '../base/react/drawer/popup/DrawerPopupCssVars.js';
	import * as DrawerPopupDataAttributes from '../base/react/drawer/popup/DrawerPopupDataAttributes.js';
	import type { DrawerPopupState } from './types.js';

	// Module-level flag to ensure we only register the CSS properties once,
	// regardless of how many Drawer components are mounted.
	let drawerSwipeVarsRegistered = false;

	/**
	 * Removes inheritance of high-frequency drawer swipe CSS variables, which
	 * reduces style recalculation cost in complex drawers with deep subtrees.
	 * See https://motion.dev/blog/web-animation-performance-tier-list
	 * under the "Improving CSS variable performance" section.
	 */
	function removeCSSVariableInheritance() {
		if (drawerSwipeVarsRegistered) {
			return;
		}

		// Intentionally keep inheritance disabled on WebKit as well. Safari doesn't support
		// opting descendants back in via `--var: inherit` for custom properties registered
		// with `inherits: false`, but Drawer does not rely on descendant access to these vars
		// (unlike ScrollArea), so we keep the performance optimization enabled.
		if (typeof CSS !== 'undefined' && 'registerProperty' in CSS) {
			[
				DrawerPopupCssVars.swipeMovementX,
				DrawerPopupCssVars.swipeMovementY,
				DrawerPopupCssVars.snapPointOffset,
			].forEach((name) => {
				try {
					CSS.registerProperty({
						name,
						syntax: '<length>',
						inherits: false,
						initialValue: '0px',
					});
				} catch {
					/* ignore already-registered */
				}
			});

			[
				{
					name: DrawerBackdropCssVars.swipeProgress,
					initialValue: '0',
				},
				{
					name: DrawerPopupCssVars.swipeStrength,
					initialValue: '1',
				},
			].forEach(({ name, initialValue }) => {
				try {
					CSS.registerProperty({
						name,
						syntax: '<number>',
						inherits: false,
						initialValue,
					});
				} catch {
					/* ignore already-registered */
				}
			});
		}

		drawerSwipeVarsRegistered = true;
	}

	const stateAttributesMapping: StateAttributesMapping<DrawerPopupState> = {
		...popupTransitionStateMapping,
		expanded(value) {
			return value ? { [DrawerPopupDataAttributes.expanded]: '' } : null;
		},
		nestedDrawerOpen(value) {
			return value ? { [DrawerPopupDataAttributes.nestedDrawerOpen]: '' } : null;
		},
		nestedDrawerSwiping(value) {
			return value ? { [DrawerPopupDataAttributes.nestedDrawerSwiping]: '' } : null;
		},
		swipeDirection(value) {
			return { [DrawerPopupDataAttributes.swipeDirection]: value };
		},
		swiping(value) {
			return value ? { [DrawerPopupDataAttributes.swiping]: '' } : null;
		},
	};
</script>

<script lang="ts">
	import { error } from '../base/utils/error.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import FloatingFocusManager from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { useDialogPortalContext } from '../base/react/dialog/portal/DialogPortalContext.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { COMPOSITE_KEYS } from '../base/react/internals/composite/composite.js';
	import { useDrawerRootContext } from '../base/react/drawer/root/DrawerRootContext.svelte.js';
	import {
		getSnapPointSwipeMovement,
		useDrawerSnapPoints,
	} from '../base/react/drawer/root/useDrawerSnapPoints.svelte.js';
	import { useDrawerViewportContext } from '../base/react/drawer/viewport/DrawerViewportContext.svelte.js';
	import { FOCUSABLE_POPUP_PROPS } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DrawerPopupProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		finalFocus,
		initialFocus,
		children,
		...elementProps
	}: DrawerPopupProps = $props();

	const store = useDialogRootContext();
	const popupRef = store.context.popupRef;

	const drawerRootContext = useDrawerRootContext();
	const {
		nestedSwipeProgressStore,
		onPopupHeightChange,
		notifyParentFrontmostHeight,
		notifyParentHasNestedDrawer,
	} = drawerRootContext;
	const swipeDirection = $derived(drawerRootContext.swipeDirection);
	const frontmostHeight = $derived(drawerRootContext.frontmostHeight);
	const hasNestedDrawer = $derived(drawerRootContext.hasNestedDrawer);
	const nestedSwiping = $derived(drawerRootContext.nestedSwiping);

	const descriptionElementId = $derived(store.useState('descriptionElementId'));
	const disablePointerDismissal = $derived(store.useState('disablePointerDismissal'));
	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const rootPopupProps = $derived(store.useState('popupProps'));
	const modal = $derived(store.useState('modal'));
	const mounted = $derived(store.useState('mounted'));
	const nested = $derived(store.useState('nested'));
	const nestedOpenDrawerCount = $derived(store.useState('nestedOpenDrawerCount'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const open = $derived(store.useState('open'));
	const openMethod = $derived(store.useState('openMethod'));
	const titleElementId = $derived(store.useState('titleElementId'));
	const role = $derived(store.useState('role'));
	const floatingId = $derived(floatingRootContext.useState('floatingId'));

	const popupId = $derived((elementProps.id as string | undefined) ?? floatingId);

	const swipe = useDrawerViewportContext();
	useDialogPortalContext();
	const snapPointsInfo = useDrawerSnapPoints();

	const nestedDrawerOpen = $derived(nestedOpenDrawerCount > 0);
	const swiping = $derived(swipe?.swiping ?? false);
	const swipeStrength = $derived(swipe?.swipeStrength ?? null);

	let popupHeight = $state.raw(0);
	let popupHeightRef = 0;

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (swipe) {
				return;
			}

			const message =
				'<Drawer.Popup> expected to be rendered within <Drawer.Viewport>. Omitting the ' +
				'viewport disables drawer swipe handling and touch scroll locking. Wrap ' +
				'<Drawer.Popup> in <Drawer.Viewport>.';
			error(message);
		});
	}

	function measureHeight() {
		const popupElement = popupRef.current;
		if (!popupElement) {
			return;
		}

		const offsetHeight = popupElement.offsetHeight;
		const currentFrontmostHeight = drawerRootContext.frontmostHeight;

		// Only skip while the element is still actually stretched beyond its last measured height.
		if (
			popupHeightRef > 0 &&
			currentFrontmostHeight > popupHeightRef &&
			offsetHeight > popupHeightRef
		) {
			return;
		}

		const keepHeightWhileNested = popupHeightRef > 0 && drawerRootContext.hasNestedDrawer;
		if (keepHeightWhileNested) {
			const oldHeight = popupHeightRef;
			popupHeight = oldHeight;
			onPopupHeightChange(oldHeight);
			return;
		}

		const nextHeight = offsetHeight;
		if (nextHeight === popupHeightRef) {
			return;
		}

		popupHeightRef = nextHeight;
		popupHeight = nextHeight;
		onPopupHeightChange(nextHeight);
	}

	useIsoLayoutEffect(
		() => {
			if (!mounted) {
				popupHeightRef = 0;
				popupHeight = 0;
				onPopupHeightChange(0);
				return undefined;
			}

			const popupElement = popupRef.current;
			if (!popupElement) {
				return undefined;
			}

			removeCSSVariableInheritance();
			measureHeight();

			if (typeof ResizeObserver !== 'function') {
				return undefined;
			}

			const resizeObserver = new ResizeObserver(measureHeight);

			resizeObserver.observe(popupElement);
			return () => {
				resizeObserver.disconnect();
			};
		},
		() => [mounted, nestedDrawerOpen, onPopupHeightChange, popupRef],
	);

	useIsoLayoutEffect(
		() => {
			const syncNestedSwipeProgress = () => {
				const popupElement = popupRef.current;
				if (!popupElement) {
					return;
				}

				const progress = nestedSwipeProgressStore.getSnapshot();
				if (progress > 0) {
					popupElement.style.setProperty(DrawerBackdropCssVars.swipeProgress, `${progress}`);
				} else {
					popupElement.style.setProperty(DrawerBackdropCssVars.swipeProgress, '0');
				}
			};

			syncNestedSwipeProgress();
			const unsubscribe = nestedSwipeProgressStore.subscribe(syncNestedSwipeProgress);
			const popupElement = popupRef.current;

			return () => {
				unsubscribe();
				if (popupElement) {
					popupElement.style.setProperty(DrawerBackdropCssVars.swipeProgress, '0');
				}
			};
		},
		() => [nestedSwipeProgressStore, popupRef],
	);

	useIsoLayoutEffect(
		() => {
			if (!open) {
				return undefined;
			}

			notifyParentFrontmostHeight?.(frontmostHeight);

			return () => {
				notifyParentFrontmostHeight?.(0);
			};
		},
		() => [frontmostHeight, open, notifyParentFrontmostHeight],
	);

	useIsoLayoutEffect(
		() => {
			if (!notifyParentHasNestedDrawer) {
				return undefined;
			}

			const present = open || transitionStatus === 'ending';
			notifyParentHasNestedDrawer(present);

			return () => {
				notifyParentHasNestedDrawer(false);
			};
		},
		() => [notifyParentHasNestedDrawer, open, transitionStatus],
	);

	useOpenChangeComplete(() => ({
		open,
		ref: popupRef,
		onComplete() {
			if (store.select('open')) {
				store.context.onOpenChangeComplete?.(true);
			}
		},
	}));

	const resolvedInitialFocus = $derived(initialFocus === undefined ? popupRef : initialFocus);

	const setPopupElement = store.useStateSetter('popupElement');

	const partState: DrawerPopupState = $derived({
		open,
		nested,
		transitionStatus,
		expanded: snapPointsInfo.activeSnapPoint === 1,
		nestedDrawerOpen,
		nestedDrawerSwiping: nestedSwiping,
		swipeDirection,
		swiping,
	});

	const popupHeightCssVarValue = $derived.by(() => {
		const shouldUseAutoHeight = !hasNestedDrawer && transitionStatus !== 'ending';
		if (popupHeight && !shouldUseAutoHeight) {
			return `${popupHeight}px`;
		}
		return undefined;
	});

	const shouldApplySnapPoints = $derived(
		snapPointsInfo.snapPoints &&
			snapPointsInfo.snapPoints.length > 0 &&
			(swipeDirection === 'down' || swipeDirection === 'up'),
	);

	const snapPointOffsetValue = $derived.by(() => {
		const activeSnapPointOffset = snapPointsInfo.activeSnapPointOffset;
		if (shouldApplySnapPoints && activeSnapPointOffset !== null) {
			return swipeDirection === 'up' ? -activeSnapPointOffset : activeSnapPointOffset;
		}
		return null;
	});

	const dragStyles = $derived.by(() => {
		let styles: Record<string, string | number | undefined> = swipe
			? swipe.getDragStyles()
			: EMPTY_OBJECT;
		if (shouldApplySnapPoints && swipeDirection === 'down') {
			const baseOffset = snapPointsInfo.activeSnapPointOffset ?? 0;
			const movementValue = Number.parseFloat(String(styles[DrawerPopupCssVars.swipeMovementY]));

			if (swiping && Number.isFinite(movementValue)) {
				styles = {
					...styles,
					transform: undefined,
					[DrawerPopupCssVars.swipeMovementY]: `${getSnapPointSwipeMovement(
						baseOffset,
						movementValue,
					)}px`,
				};
			} else {
				styles = {
					...styles,
					transform: undefined,
				};
			}
		}
		return styles;
	});
</script>

<FloatingFocusManager
	context={floatingRootContext}
	openInteractionType={openMethod}
	disabled={!mounted}
	closeOnFocusOut={!disablePointerDismissal}
	initialFocus={resolvedInitialFocus}
	returnFocus={finalFocus}
	modal={modal !== false}
	restoreFocus="popup"
>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={partState}
		bind:ref
		refs={[popupRef, setPopupElement]}
		{stateAttributesMapping}
		props={mergeProps(
			rootPopupProps,
			{
				id: popupId,
				'aria-labelledby': titleElementId,
				'aria-describedby': descriptionElementId,
				role,
				...FOCUSABLE_POPUP_PROPS,
				hidden: !mounted,
				onkeydown(event: KeyboardEvent) {
					if (COMPOSITE_KEYS.has(event.key)) {
						event.stopPropagation();
					}
				},
				style: {
					...dragStyles,
					[DrawerBackdropCssVars.swipeProgress]: '0',
					[DrawerPopupCssVars.nestedDrawers]: nestedOpenDrawerCount,
					[DrawerPopupCssVars.height]: popupHeightCssVarValue,
					[DrawerPopupCssVars.snapPointOffset]:
						typeof snapPointOffsetValue === 'number' ? `${snapPointOffsetValue}px` : '0px',
					[DrawerPopupCssVars.frontmostHeight]: frontmostHeight
						? `${frontmostHeight}px`
						: undefined,
					[DrawerPopupCssVars.swipeStrength]:
						typeof swipeStrength === 'number' && Number.isFinite(swipeStrength) && swipeStrength > 0
							? `${swipeStrength}`
							: '1',
				},
			},
			elementProps,
		)}
		{children}
	/>
</FloatingFocusManager>
