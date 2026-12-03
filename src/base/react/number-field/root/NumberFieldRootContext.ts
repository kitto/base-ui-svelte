// Svelte port of packages/react/src/number-field/root/NumberFieldRootContext.ts @ v1.9.0
// Svelte: the context object exposes reactive values through getters.
import { getContext, setContext } from 'svelte';
import type {
	NumberFieldRootCommitEventDetails,
	NumberFieldRootChangeEventDetails,
	NumberFieldRootState,
} from '../../../../number-field/types.js';
import type { EventWithOptionalKeyState, IncrementValueParameters } from '../utils/types.js';

export type InputMode = 'numeric' | 'decimal' | 'text';

export interface NumberFieldRootContext {
	readonly minWithDefault: number;
	readonly maxWithDefault: number;
	readonly id: string | undefined;
	setValue: (value: number | null, details: NumberFieldRootChangeEventDetails) => boolean;
	getStepAmount: (event?: EventWithOptionalKeyState) => number;
	incrementValue: (amount: number, params: IncrementValueParameters) => boolean;
	inputRef: { current: HTMLInputElement | null };
	focusInput: () => void;
	allowInputSyncRef: { current: boolean | null };
	formatOptionsRef: { current: Intl.NumberFormatOptions | undefined };
	valueRef: { current: number | null };
	lastChangedValueRef: { current: number | null };
	hasPendingCommitRef: { current: boolean };
	readonly name: string | undefined;
	readonly nameProp: string | undefined;
	readonly inputMode: InputMode;
	getAllowedNonNumericKeys: () => Set<string>;
	readonly min: number | undefined;
	readonly max: number | undefined;
	setInputValue: (value: string) => void;
	readonly locale: Intl.LocalesArgument;
	setIsScrubbing: (scrubbing: boolean) => void;
	readonly state: NumberFieldRootState;
	onValueCommitted: (value: number | null, eventDetails: NumberFieldRootCommitEventDetails) => void;
}

const NumberFieldRootContextKey = Symbol('NumberFieldRootContext');

export function setNumberFieldRootContext(value: NumberFieldRootContext) {
	setContext(NumberFieldRootContextKey, value);
}

export function useNumberFieldRootContext() {
	const context = getContext<NumberFieldRootContext | undefined>(NumberFieldRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: NumberFieldRootContext is missing. NumberField parts must be placed within <NumberField.Root>.',
		);
	}

	return context;
}
