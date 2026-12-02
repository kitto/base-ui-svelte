// Ported from mui/base-ui packages/react/src/accordion/item/AccordionItemContext.ts @ v1.9.0
// Svelte: the item sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import type { AccordionItemState } from '../../../../accordion/types.js';

export interface AccordionItemContext {
	readonly defaultTriggerId?: string | undefined;
	readonly open: boolean;
	readonly state: AccordionItemState;
	setTriggerId: Dispatch<SetStateAction<string | null | undefined>>;
	readonly triggerId?: string | undefined;
}

const AccordionItemContextKey = Symbol('AccordionItemContext');

export function setAccordionItemContext(value: AccordionItemContext) {
	setContext(AccordionItemContextKey, value);
}

export function useAccordionItemContext() {
	const context = getContext<AccordionItemContext | undefined>(AccordionItemContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: AccordionItemContext is missing. Accordion parts must be placed within <Accordion.Item>.',
		);
	}
	return context;
}
