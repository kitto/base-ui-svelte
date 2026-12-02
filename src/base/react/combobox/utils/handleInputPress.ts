// Ported from mui/base-ui packages/react/src/combobox/utils/handleInputPress.ts @ v1.9.0
import { isElement } from '@floating-ui/utils/dom';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { getTarget, isInteractiveElement } from '../../floating-ui-react/utils/element.js';
import type { ComboboxStore } from '../store.js';

/**
 * Focuses the input and opens the popup for a press on a wrapper of the input, such as
 * `Combobox.InputGroup` or `Combobox.Chips`.
 */
export function handleInputPress(
	event: MouseEvent & { baseUIHandlerPrevented?: boolean | undefined },
	store: ComboboxStore,
	disabled: boolean,
	shouldIgnoreTarget?: ((target: Element | null) => boolean) | undefined,
) {
	if (event.baseUIHandlerPrevented) {
		return;
	}

	const target = getTarget(event);
	const targetElement = isElement(target) ? target : null;
	if (
		targetElement !== event.currentTarget &&
		(shouldIgnoreTarget?.(targetElement) || isInteractiveElement(targetElement))
	) {
		return;
	}

	event.preventDefault();

	if (disabled) {
		return;
	}

	store.context.inputRef.current?.focus();

	if (store.state.openOnInputClick) {
		store.context.setOpen(true, createChangeEventDetails(REASONS.inputPress, event));
	}
}
