// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useFocus.ts @ v1.9.0
// Svelte: props come through a getter. React's bubbling `onFocus`/`onBlur` are
// `onfocusin`/`onfocusout`, and `event.nativeEvent` is `event`. Call during component init.
import { getWindow, isElement, isHTMLElement } from '@floating-ui/utils/dom';
import { addEventListener } from '../../../utils/addEventListener.js';
import { platform } from '../../../utils/platform/index.js';
import { mergeCleanups } from '../../../utils/mergeCleanups.js';
import { ownerDocument } from '../../../utils/owner.js';
import { useTimeout } from '../../../utils/useTimeout.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { useValueAsRef } from '../../../utils/useValueAsRef.svelte.js';
import type { ElementProps, FloatingRootContext } from '../types.js';
import { createAttribute } from '../utils/createAttribute.js';
import {
	activeElement,
	contains,
	getTarget,
	isTargetInsideEnabledTrigger,
	isTypeableElement,
	matchesFocusVisible,
} from '../utils/element.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type { FloatingUIOpenChangeDetails } from '../../internals/types.js';

const isMacSafari = platform.os.mac && platform.engine.webkit;

export interface UseFocusProps {
	/**
	 * Whether the Hook is enabled, including all internal Effects and event
	 * handlers.
	 * @default true
	 */
	enabled?: boolean | undefined;
	/**
	 * Waits for the specified time before opening.
	 * @default undefined
	 */
	delay?: number | undefined;
}

/**
 * Opens the floating element while the reference element has focus, like CSS
 * `:focus`.
 * @see https://floating-ui.com/docs/useFocus
 */
export function useFocus(
	storeOrGetter: FloatingRootContext | (() => FloatingRootContext),
	getProps: () => UseFocusProps = () => ({}),
): ElementProps {
	const enabled = $derived(getProps().enabled ?? true);
	const latestProps = useValueAsRef(getProps);

	// Svelte port: a getter lets a trigger follow a handle's store when a Root attaches its own,
	// as React re-renders the trigger with the new `floatingRootContext`.
	const getStore = typeof storeOrGetter === 'function' ? storeOrGetter : () => storeOrGetter;
	const store = $derived(getStore());
	const events = $derived(store.context.events);
	const dataRef = $derived(store.context.dataRef);

	const blockFocusRef = { current: false };
	// Track which reference should be blocked from re-opening after Escape/press dismissal.
	const blockedReferenceRef: { current: Element | null } = { current: null };
	const keyboardModalityRef = { current: true };

	const timeout = useTimeout();

	useIsoLayoutEffect(
		() => {
			const domReference = store.select('domReferenceElement');

			if (!enabled) {
				return undefined;
			}

			const win = getWindow(domReference);

			// If the reference was focused and the user left the tab/window, and the
			// floating element was not open, the focus should be blocked when they
			// return to the tab/window.
			function onBlur() {
				const currentDomReference = store.select('domReferenceElement');
				if (
					!store.select('open') &&
					isHTMLElement(currentDomReference) &&
					currentDomReference === activeElement(ownerDocument(currentDomReference))
				) {
					blockFocusRef.current = true;
					blockedReferenceRef.current = currentDomReference;
				}
			}

			function onKeyDown() {
				keyboardModalityRef.current = true;
			}

			function onPointerDown() {
				keyboardModalityRef.current = false;
			}

			return mergeCleanups(
				addEventListener(win, 'blur', onBlur),
				isMacSafari && addEventListener(win, 'keydown', onKeyDown, true),
				isMacSafari && addEventListener(win, 'pointerdown', onPointerDown, true),
			);
		},
		() => [store, enabled],
	);

	useIsoLayoutEffect(
		() => {
			if (!enabled) {
				return undefined;
			}

			function onOpenChangeLocal(details: FloatingUIOpenChangeDetails) {
				if (details.reason === REASONS.triggerPress || details.reason === REASONS.escapeKey) {
					const referenceElement = store.select('domReferenceElement');
					if (isElement(referenceElement)) {
						blockedReferenceRef.current = referenceElement;
						blockFocusRef.current = true;
					}
				}
			}

			events.on('openchange', onOpenChangeLocal);
			return () => {
				events.off('openchange', onOpenChangeLocal);
			};
		},
		() => [events, enabled, store],
	);

	function resetBlockedFocus() {
		blockFocusRef.current = false;
		blockedReferenceRef.current = null;
	}

	const reference: ElementProps['reference'] = {
		onmouseleave() {
			resetBlockedFocus();
		},
		onfocusin(event: FocusEvent) {
			const focusTarget = event.currentTarget as Element;
			const { delay } = latestProps.current;

			if (blockFocusRef.current) {
				if (blockedReferenceRef.current === focusTarget) {
					return;
				}

				resetBlockedFocus();
			}

			const target = getTarget(event);

			if (isElement(target)) {
				// Safari fails to match `:focus-visible` if focus was initially
				// outside the document.
				if (isMacSafari && !event.relatedTarget) {
					if (!keyboardModalityRef.current && !isTypeableElement(target)) {
						return;
					}
				} else if (!matchesFocusVisible(target)) {
					return;
				}
			}

			const movedFromOtherEnabledTrigger = isTargetInsideEnabledTrigger(
				event.relatedTarget,
				store.context.triggerElements,
			);

			const currentTarget = event.currentTarget as HTMLElement;

			if ((store.select('open') && movedFromOtherEnabledTrigger) || !delay) {
				store.setOpen(true, createChangeEventDetails(REASONS.triggerFocus, event, currentTarget));
				return;
			}

			timeout.start(delay, () => {
				if (blockFocusRef.current) {
					return;
				}

				store.setOpen(true, createChangeEventDetails(REASONS.triggerFocus, event, currentTarget));
			});
		},
		onfocusout(event: FocusEvent) {
			resetBlockedFocus();

			const relatedTarget = event.relatedTarget;

			// Hit the non-modal focus management portal guard. Focus will be
			// moved into the floating element immediately after.
			const movedToFocusGuard =
				isElement(relatedTarget) &&
				relatedTarget.hasAttribute(createAttribute('focus-guard')) &&
				relatedTarget.getAttribute('data-type') === 'outside';

			// Wait for the window blur listener to fire.
			timeout.start(0, () => {
				const domReference = store.select('domReferenceElement');
				const activeEl = activeElement(ownerDocument(domReference));

				// Focus left the page, keep it open.
				if (!relatedTarget && activeEl === domReference) {
					return;
				}

				// When focusing the reference element (e.g. regular click), then
				// clicking into the floating element, prevent it from hiding.
				// Note: it must be focusable, e.g. `tabindex="-1"`.
				// We can not rely on relatedTarget to point to the correct element
				// as it will only point to the shadow host of the newly focused element
				// and not the element that actually has received focus if it is located
				// inside a shadow root.
				if (
					contains(dataRef.current.floatingContext?.refs.floating.current, activeEl) ||
					contains(domReference, activeEl) ||
					movedToFocusGuard
				) {
					return;
				}

				// If the next focused element is one of the triggers, do not close
				// the floating element. The focus handler of that trigger will
				// handle the open state.
				const nextFocusedElement = relatedTarget ?? activeEl;
				if (isTargetInsideEnabledTrigger(nextFocusedElement, store.context.triggerElements)) {
					return;
				}

				store.setOpen(false, createChangeEventDetails(REASONS.triggerFocus, event));
			});
		},
	};

	return {
		get reference() {
			return enabled ? reference : undefined;
		},
		get trigger() {
			return enabled ? reference : undefined;
		},
	};
}
