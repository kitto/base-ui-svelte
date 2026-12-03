// Ported from mui/base-ui packages/react/src/internals/labelable-provider/LabelableContext.ts @ v1.9.0
// Svelte: the provider sets one object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import { NOOP } from '../../../utils/empty.js';
import type { HTMLProps } from '../types.js';

export interface LabelableContext {
	/**
	 * The `id` of the labelable element.
	 * When `null` the label omits `htmlFor`, either because the association is implicit or
	 * because the control takes its name from `aria-labelledby`.
	 */
	readonly controlId: string | null | undefined;
	registerControlId: (
		source: symbol,
		id: string | null | typeof FALLBACK_CONTROL_ID | undefined,
	) => void;
	resetControlId: () => void;
	/**
	 * The `id` of the label.
	 */
	readonly labelId: string | undefined;
	setLabelId: Dispatch<SetStateAction<string | undefined>>;
	/**
	 * An array of `id`s of elements that provide an accessible description.
	 */
	readonly messageIds: string[];
	setMessageIds: Dispatch<SetStateAction<string[]>>;
	getDescriptionProps: (externalProps: HTMLProps) => HTMLProps;
}

/**
 * PORT: registered by a control without an explicit `id`. It selects the provider's own id, but only
 * once no control with an explicit `id` is still registered. See `useLabelableId`.
 */
export const FALLBACK_CONTROL_ID: unique symbol = Symbol('FallbackControlId');

export const DEFAULT_LABELABLE_CONTEXT: LabelableContext = {
	controlId: undefined,
	registerControlId: NOOP,
	resetControlId: NOOP,
	labelId: undefined,
	setLabelId: NOOP,
	messageIds: [],
	setMessageIds: NOOP,
	getDescriptionProps: (externalProps: HTMLProps) => externalProps,
};

const LabelableContextKey = Symbol('LabelableContext');

/**
 * A context for providing [labelable elements](https://html.spec.whatwg.org/multipage/forms.html#category-label)\
 * with an accessible name (label) and description.
 */
export function setLabelableContext(value: LabelableContext) {
	setContext(LabelableContextKey, value);
}

export function useLabelableContext(): LabelableContext {
	return getContext<LabelableContext | undefined>(LabelableContextKey) ?? DEFAULT_LABELABLE_CONTEXT;
}
