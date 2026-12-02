<!--
	Ported from mui/base-ui packages/react/src/navigation-menu/root/NavigationMenuRoot.tsx @ v1.9.0.
	A root outside another navigation menu sets up its own floating tree.
-->
<script lang="ts" generics="Value = any">
	import { untrack } from 'svelte';
	import { isHTMLElement } from '@floating-ui/utils/dom';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import FloatingTree from '../base/react/floating-ui-react/components/FloatingTree.component.svelte';
	import { useFloatingParentNodeId } from '../base/react/floating-ui-react/components/FloatingTree.svelte.js';
	import type { FloatingRootContext } from '../base/react/floating-ui-react/types.js';
	import { activeElement, contains } from '../base/react/floating-ui-react/utils.js';
	import { provideReactTreeScope } from '../base/react/floating-ui-react/utils/reactTreeScope.js';
	import {
		setNavigationMenuRootContext,
		useNavigationMenuRootContext,
		type NavigationMenuActivationDirection,
		type NavigationMenuPopupAutoSizeResetState,
		type NavigationMenuRootChangeEventDetails,
		type NavigationMenuRootChangeEventReason,
		type NavigationMenuRootContext,
	} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import NavigationMenuTreeContext from '../base/react/navigation-menu/root/NavigationMenuTreeContext.svelte';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { useUnmountAfterClose } from '../base/react/internals/useUnmountAfterClose.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { attachPreventUnmountOnClose } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import * as NavigationMenuPositionerCssVars from '../base/react/navigation-menu/positioner/NavigationMenuPositionerCssVars.js';
	import { setSharedFixedSize } from '../base/react/navigation-menu/utils/setSharedFixedSize.js';
	import type { NavigationMenuRootProps } from './types.js';

	const blockedReturnFocusReasons = new Set<string>([
		REASONS.triggerHover,
		REASONS.outsidePress,
		REASONS.focusOut,
	]);

	function getPositionerFixedSize(positionerElement: HTMLElement) {
		// Read the last fixed positioner size rather than measuring the popup now:
		// during a controlled close, the popup can already be in its exit render and
		// report 0 before the closing transition gets a stable size to animate from.
		const width =
			parseFloat(
				positionerElement.style.getPropertyValue(NavigationMenuPositionerCssVars.positionerWidth),
			) || 0;
		const height =
			parseFloat(
				positionerElement.style.getPropertyValue(NavigationMenuPositionerCssVars.positionerHeight),
			) || 0;

		if (width <= 0 || height <= 0) {
			return null;
		}

		return { width, height };
	}

	let {
		defaultValue = null,
		value: valueParam = $bindable(),
		onValueChange,
		actionsRef,
		delay = 50,
		closeDelay = 50,
		orientation = 'horizontal',
		onOpenChangeComplete,
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuRootProps<Value> = $props();

	const nested = useFloatingParentNodeId() != null;
	const parentRootContext = useNavigationMenuRootContext(true);

	const valueState = useControlled<Value | null>({
		controlled: () => valueParam,
		default: () => defaultValue,
		name: 'NavigationMenu',
		state: 'value',
	});
	const value = $derived(valueState.value);

	// Derive open state from value being non-nullish
	const open = $derived(value != null);

	let closeReason: NavigationMenuRootChangeEventReason | undefined;
	const rootRef = { current: null as HTMLElement | null };

	let positionerElement = $state.raw<HTMLElement | null>(null);
	let popupElement = $state.raw<HTMLElement | null>(null);
	let viewportElement = $state.raw<HTMLElement | null>(null);
	let viewportTargetElement = $state.raw<HTMLElement | null>(null);
	let activationDirection = $state.raw<NavigationMenuActivationDirection>(null);
	let floatingRootContext = $state.raw<FloatingRootContext | undefined>(undefined);
	let viewportInert = $state(false);

	const prevTriggerElementRef = { current: null as Element | null | undefined };
	// Svelte: state, so the trigger's observer follows the content that mounts into the viewport
	// after the popup (React renders both in one commit before its effects run).
	const currentContentRef = $state({ current: null as HTMLDivElement | null });
	const beforeInsideRef = { current: null as HTMLSpanElement | null };
	const afterInsideRef = { current: null as HTMLSpanElement | null };
	const beforeOutsideRef = { current: null as HTMLSpanElement | null };
	const afterOutsideRef = { current: null as HTMLSpanElement | null };
	// Shared across triggers so a newly active trigger can cancel a stale
	// popup auto-size reset scheduled by the previously active trigger.
	const popupAutoSizeResetRef = {
		current: { abortController: null, owner: null } as NavigationMenuPopupAutoSizeResetState,
	};

	let preventUnmountOnClose = $state(false);
	// Plain copies for the unmount callback, which can run after teardown.
	let latestPopupElement: HTMLElement | null = null;
	let latestOnOpenChangeComplete: typeof onOpenChangeComplete;
	useIsoLayoutEffect(() => {
		latestPopupElement = popupElement;
		latestOnOpenChangeComplete = onOpenChangeComplete;
	});

	const unmountAfterClose = useUnmountAfterClose(() => ({
		open,
		ref: {
			get current() {
				return popupElement;
			},
		},
		preventUnmountOnClose,
		setPreventUnmountOnClose(next: boolean) {
			preventUnmountOnClose = next;
		},
		onUnmount() {
			const popup = latestPopupElement;
			const doc = ownerDocument(rootRef.current);
			const activeEl = activeElement(doc);

			const isReturnFocusBlocked = closeReason ? blockedReturnFocusReasons.has(closeReason) : false;

			if (
				!isReturnFocusBlocked &&
				isHTMLElement(prevTriggerElementRef.current) &&
				(activeEl === ownerDocument(popup).body || contains(popup, activeEl)) &&
				popup
			) {
				prevTriggerElementRef.current.focus({ preventScroll: true });
				prevTriggerElementRef.current = undefined;
			}

			latestOnOpenChangeComplete?.(false);
			activationDirection = null;
			floatingRootContext = undefined;

			currentContentRef.current = null;
			closeReason = undefined;
		},
	}));
	const mounted = $derived(unmountAfterClose.mounted);
	const transitionStatus = $derived(unmountAfterClose.transitionStatus);

	// The viewport target may be the animated element instead of the popup.
	useOpenChangeComplete(() => ({
		enabled: mounted && !open && !unmountAfterClose.preventUnmountingOnClose,
		open,
		ref: viewportTargetElement,
		onComplete() {
			if (!untrack(() => open)) {
				unmountAfterClose.forceUnmount();
			}
		},
	}));

	useIsoLayoutEffect(
		() => {
			if (open) {
				return;
			}

			if (!positionerElement || !popupElement) {
				return;
			}

			const closeTransitionSize = getPositionerFixedSize(positionerElement);

			if (!closeTransitionSize) {
				return;
			}

			// No cleanup is needed for this fixed size: if the popup unmounts, the inline
			// styles are removed with it. If it stays mounted, reopening runs the trigger's
			// sizing logic which clears these vars via `clearFixedSizes`/`setAutoSizes`.
			setSharedFixedSize(
				popupElement,
				positionerElement,
				closeTransitionSize.width,
				closeTransitionSize.height,
			);
		},
		() => [open, popupElement, positionerElement],
	);

	$effect(() => {
		void value;
		untrack(() => {
			viewportInert = false;
		});
	});

	function setValue(
		nextValue: Value | null,
		eventDetails: Omit<NavigationMenuRootChangeEventDetails, 'preventUnmountOnClose'>,
	) {
		const currentValue = untrack(() => value);
		if (nextValue == null) {
			closeReason = eventDetails.reason;
		}

		const changeEventDetails = eventDetails as NavigationMenuRootChangeEventDetails;
		const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(changeEventDetails);

		if (nextValue !== currentValue) {
			onValueChange?.(nextValue, changeEventDetails);
		}

		if (eventDetails.isCanceled) {
			return;
		}

		if (nextValue == null) {
			// A redundant close (for example the trigger's blur after an imperative close) skips
			// `onValueChange`, so it can't opt out again and must not discard the recorded opt-out.
			if (currentValue != null) {
				preventUnmountOnClose = shouldPreventUnmountOnClose();
			}
			activationDirection = null;
			floatingRootContext = undefined;
		}

		valueState.setValue(nextValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled root writes the new value
		// back to the parent's binding.
		if (untrack(() => valueParam) !== undefined) {
			valueParam = nextValue;
		}

		if (
			nested &&
			nextValue == null &&
			eventDetails.reason === REASONS.linkPress &&
			parentRootContext
		) {
			parentRootContext.setValue(null, eventDetails);
		}
	}

	// `useImperativeHandle(actionsRef, …)`
	useIsoLayoutEffect(
		() => {
			if (!actionsRef) {
				return undefined;
			}
			const target = actionsRef;
			target.current = {
				unmount: unmountAfterClose.forceUnmount,
				close: () => setValue(null, createChangeEventDetails(REASONS.imperativeAction)),
			};
			return () => {
				target.current = null;
			};
		},
		() => [actionsRef],
	);

	const contextActivationDirection = $derived(open ? activationDirection : null);

	const context: NavigationMenuRootContext<Value> = {
		get open() {
			return open;
		},
		get value() {
			return value;
		},
		setValue,
		get mounted() {
			return mounted;
		},
		get transitionStatus() {
			return transitionStatus;
		},
		get positionerElement() {
			return positionerElement;
		},
		setPositionerElement(element) {
			positionerElement = element;
		},
		get popupElement() {
			return popupElement;
		},
		setPopupElement(element) {
			popupElement = element;
		},
		get viewportElement() {
			return viewportElement;
		},
		setViewportElement(element) {
			viewportElement = element;
		},
		get viewportTargetElement() {
			return viewportTargetElement;
		},
		setViewportTargetElement(element) {
			viewportTargetElement = element;
		},
		get activationDirection() {
			return contextActivationDirection;
		},
		setActivationDirection(direction) {
			activationDirection = direction;
		},
		get floatingRootContext() {
			return floatingRootContext;
		},
		setFloatingRootContext(next) {
			floatingRootContext = next;
		},
		currentContentRef,
		nested,
		rootRef,
		beforeInsideRef,
		afterInsideRef,
		beforeOutsideRef,
		afterOutsideRef,
		prevTriggerElementRef,
		popupAutoSizeResetRef,
		get delay() {
			return delay;
		},
		get closeDelay() {
			return closeDelay;
		},
		get orientation() {
			return orientation;
		},
		get viewportInert() {
			return viewportInert;
		},
		setViewportInert(inert) {
			viewportInert = inert;
		},
	};

	setNavigationMenuRootContext(context);

	// Svelte: stands in for React's event bubbling through portals (see reactTreeScope.ts).
	provideReactTreeScope();
</script>

{#snippet tree()}
	<NavigationMenuTreeContext
		{render}
		class={className}
		{style}
		bind:ref
		{children}
		{elementProps}
	/>
{/snippet}

{#if nested}
	{@render tree()}
{:else}
	<!-- FloatingTree provides context to nested menus -->
	<FloatingTree>
		{@render tree()}
	</FloatingTree>
{/if}
