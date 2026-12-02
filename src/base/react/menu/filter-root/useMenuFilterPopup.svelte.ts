// Svelte port of packages/react/src/menu/filter-root/useMenuFilterPopup.ts @ v1.9.0
// `getOrientation` is a getter. Call during component init. React's `onFocus` is `focusin`.
import { isElement, isHTMLElement } from '@floating-ui/utils/dom';
import { ownerDocument } from '../../../utils/owner.js';
import { warn } from '../../../utils/warn.js';
import { activeElement, contains, getTarget } from '../../../utils/shadowDom.js';
import { isTypeableElement } from '../../floating-ui-react/utils/element.js';
import { useFilterDropdownRootContext } from '../../filter-dropdown/FilterDropdownRootContext.svelte.js';
import { isRefocusingOwner, refocusOwner } from '../../filter-dropdown/refocusOwner.js';
import type { MenuRoot } from '../root/MenuRoot.js';
import { isCrossOrientationCloseKey } from '../../floating-ui-react/hooks/useListNavigation.svelte.js';
import { useDirection } from '../../internals/direction-context/DirectionContext.svelte.js';

export function useMenuFilterPopup(
	getOrientation: () => MenuRoot.Orientation,
): Record<string, unknown> {
	const context = useFilterDropdownRootContext();
	const direction = useDirection();

	// Focus that entered a nested popup by keyboard or click stays there while the pointer crosses
	// the parent popup. Returning to a submenu trigger restores focus to the parent input. Focus
	// that merely followed the pointer in follows it back out.
	let nestedFocus: Element | null = null;
	// A tap fires compatibility mouse events, which must not focus the input and raise the
	// on-screen keyboard.
	let pointerType = 'mouse';

	function trackPointerType(event: PointerEvent) {
		pointerType = event.pointerType || 'mouse';
	}

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (context.open && context.focusOwnerRef.current === null) {
				warn(
					'A filterable menu opened without a <Menu.Input>. Render the input inside ' +
						'<Menu.Popup>, or drop <Menu.FilterProvider> for a menu that does not filter.',
				);
			}
		});
	}

	function restoreInputFocus(event: MouseEvent, enteredTrigger: boolean) {
		const focusOwner = context.focusOwnerRef.current;
		if (!context.open || !focusOwner) {
			return;
		}

		const currentTarget = event.currentTarget as HTMLElement;
		const activeEl = activeElement(ownerDocument(currentTarget));
		if (activeEl === focusOwner || contains(currentTarget, activeEl)) {
			return;
		}

		// Nested popups are portalled. In React their events bubble through the React tree; in the
		// DOM they only reach this popup when it contains them. The composed path only contains this
		// popup when the pointer is really over it, and a closing popup must not re-capture focus
		// during its exit transition.
		let submenuTrigger: HTMLElement | null = null;
		const nearestPopup = event.composedPath().find((node) => {
			if (!isHTMLElement(node)) {
				return false;
			}
			if (node.getAttribute('role') === 'dialog' || node.hasAttribute('data-rootownerid')) {
				return true;
			}
			if (node.hasAttribute('aria-haspopup')) {
				submenuTrigger = node;
			}
			return false;
		});
		if (nearestPopup !== currentTarget) {
			return;
		}

		// A nested popup that took focus keeps it while the pointer moves over the parent popup.
		// Entering a submenu trigger returns focus to the parent's input.
		if (nestedFocus && !(enteredTrigger && submenuTrigger)) {
			return;
		}
		if (
			enteredTrigger &&
			submenuTrigger &&
			isElement(event.relatedTarget) &&
			contains(submenuTrigger, event.relatedTarget as Element)
		) {
			return;
		}
		refocusOwner(focusOwner);
	}

	return {
		// The input owns virtual focus.
		'aria-activedescendant': undefined,
		// Not valid on a dialog; the list's implicit orientation is already vertical.
		'aria-orientation': undefined,
		onmousedown(event: MouseEvent) {
			if (getTarget(event) === event.currentTarget) {
				// Keep focus on the virtual focus owner when the popup's own background is pressed.
				event.preventDefault();
			}
		},
		onpointerdown: trackPointerType,
		// `pointerover` precedes the compatibility `mouseover`, so a mouse entering right after a tap
		// is recognized before the handoff below.
		onpointerover: trackPointerType,
		onpointermove: trackPointerType,
		onmousemove(event: MouseEvent) {
			if (pointerType === 'mouse') {
				restoreInputFocus(event, false);
			}
		},
		onmouseover(event: MouseEvent) {
			if (pointerType === 'mouse' && nestedFocus) {
				restoreInputFocus(event, true);
			}
		},
		onfocusin(event: FocusEvent) {
			// `focusin` bubbles, so this also sees the owner itself being focused.
			const target = getTarget(event);
			const currentTarget = event.currentTarget as HTMLElement;
			const focusOwner = context.focusOwnerRef.current;

			if (target === focusOwner) {
				nestedFocus = null;
			} else if (
				isHTMLElement(target) &&
				!contains(currentTarget, target as Element) &&
				!isRefocusingOwner()
			) {
				nestedFocus = target as Element;
			}

			// Focus that lands on the popup itself, the focus manager's fallback target, moves on to
			// the input, which owns focus while the menu filters.
			if (context.open && target === currentTarget) {
				focusOwner?.focus({ preventScroll: true });
			}
		},
		onkeydown(event: KeyboardEvent) {
			const target = getTarget(event);
			if (target === context.focusOwnerRef.current || isTypeableElement(target)) {
				return;
			}

			if (isCrossOrientationCloseKey(event.key, getOrientation(), direction() === 'rtl', false)) {
				context.focusOwnerRef.current?.focus({ preventScroll: true });
				// Keep the key from the parent.
				event.stopPropagation();
			}
		},
	};
}
