// Svelte port of packages/react/src/number-field/scrub-area/NumberFieldScrubAreaContext.ts @ v1.9.0
// Svelte: the context object exposes reactive values through getters.
import { getContext, setContext } from 'svelte';

export interface NumberFieldScrubAreaContext {
	readonly isScrubbing: boolean;
	readonly isTouchInput: boolean;
	readonly isPointerLockDenied: boolean;
	scrubAreaCursorRef: { current: HTMLSpanElement | null };
}

const NumberFieldScrubAreaContextKey = Symbol('NumberFieldScrubAreaContext');

export function setNumberFieldScrubAreaContext(value: NumberFieldScrubAreaContext) {
	setContext(NumberFieldScrubAreaContextKey, value);
}

export function useNumberFieldScrubAreaContext() {
	const context = getContext<NumberFieldScrubAreaContext | undefined>(
		NumberFieldScrubAreaContextKey,
	);
	if (context === undefined) {
		throw new Error(
			'Base UI: NumberFieldScrubAreaContext is missing. NumberFieldScrubArea parts must be placed within <NumberField.ScrubArea>.',
		);
	}
	return context;
}
