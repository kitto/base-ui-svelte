// Ported from mui/base-ui packages/react/src/accordion/root/AccordionRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type {
	AccordionRootChangeEventDetails,
	AccordionRootState,
	AccordionValue,
} from '../../../../accordion/types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface AccordionRootContext<Value = any> {
	readonly disabled: boolean;
	handleValueChange: (
		newValue: AccordionValue<Value>[number],
		nextOpen: boolean,
		eventDetails: AccordionRootChangeEventDetails,
	) => void;
	readonly hiddenUntilFound: boolean;
	readonly keepMounted: boolean;
	readonly state: AccordionRootState<Value>;
	readonly value: AccordionValue<Value>;
}

const AccordionRootContextKey = Symbol('AccordionRootContext');

export function setAccordionRootContext(value: AccordionRootContext) {
	setContext(AccordionRootContextKey, value);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useAccordionRootContext<Value = any>() {
	const context = getContext<AccordionRootContext<Value> | undefined>(AccordionRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: AccordionRootContext is missing. Accordion parts must be placed within <Accordion.Root>.',
		);
	}
	return context;
}
