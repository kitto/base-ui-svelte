// Ported from mui/base-ui packages/react/src/utils/popups/useTriggerFocusGuards.ts @ v1.9.0
// Svelte: `ReactDOM.flushSync` is Svelte's `flushSync`; `event.nativeEvent` is the event itself.
import { flushSync } from 'svelte';
import type * as React from '../../../shims/react.js';
import { getTabbableNearElement, isOutsideEvent } from '../../floating-ui-react/utils/tabbable.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';

/**
 * Minimal store interface required by the focus guard hook.
 * Both PopoverStore and MenuStore satisfy this interface.
 */
interface TriggerFocusGuardStore {
	setOpen(open: boolean, eventDetails: BaseUIChangeEventDetails<typeof REASONS.focusOut>): void;
	select(key: 'positionerElement'): HTMLElement | null;
	context: {
		/**
		 * Shared with the focus manager through `getInsideElements` so that blurring the trigger
		 * onto this guard does not close the popup before the guard's own focus handler runs.
		 */
		readonly beforeTriggerFocusGuardRef: React.RefObject<HTMLElement | null>;
		readonly beforeContentFocusGuardRef: React.RefObject<HTMLElement | null>;
		readonly triggerFocusTargetRef: React.RefObject<HTMLElement | null>;
	};
}

/**
 * Provides focus guard handlers for popup triggers (Popover, Menu).
 *
 * When the popup is open, invisible focus guard elements are placed before and after
 * the trigger. These handlers close the popup and move focus to the appropriate
 * tabbable element when the guards receive focus (i.e. when the user tabs out).
 */
export function useTriggerFocusGuards(
	storeOrGetter: TriggerFocusGuardStore | (() => TriggerFocusGuardStore),
	triggerElementRef: React.RefObject<HTMLElement | null>,
) {
	// Svelte port: a getter lets a trigger follow a handle's store when a Root attaches its own.
	const getStore = typeof storeOrGetter === 'function' ? storeOrGetter : () => storeOrGetter;
	function closeAndFocus(
		event: FocusEvent,
		direction: 1 | -1,
		positionerElement: HTMLElement | null,
	) {
		const guard = event.currentTarget as HTMLElement;

		flushSync(() => {
			getStore().setOpen(false, createChangeEventDetails(REASONS.focusOut, event, guard));
		});

		// The close callback may change the tab order. Resolve it after the flush, using
		// the trigger as the anchor if the guard unmounted, even when its tabIndex is -1.
		getTabbableNearElement(
			guard.isConnected ? guard : triggerElementRef.current,
			direction,
			positionerElement,
		)?.focus();
	}

	function handlePreFocusGuardFocus(event: FocusEvent) {
		closeAndFocus(event, -1, getStore().select('positionerElement'));
	}

	function handleFocusTargetFocus(event: FocusEvent) {
		const positionerElement = getStore().select('positionerElement');
		if (positionerElement && isOutsideEvent(event, positionerElement)) {
			getStore().context.beforeContentFocusGuardRef.current?.focus();
		} else {
			closeAndFocus(event, 1, positionerElement);
		}
	}

	return { handlePreFocusGuardFocus, handleFocusTargetFocus };
}
