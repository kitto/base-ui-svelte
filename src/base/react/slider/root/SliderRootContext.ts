// Svelte port of packages/react/src/slider/root/SliderRootContext.ts @ v1.9.0
// Svelte: the context object exposes reactive values through getters, and React's state setters
// are plain functions.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import type { Orientation } from '../../internals/types.js';
import type { CompositeMetadata } from '../../internals/composite/list/CompositeList.svelte';
import type { UseFieldValidationReturnValue } from '../../field/root/useFieldValidation.svelte.js';
import type {
	SliderRootChangeEventDetails,
	SliderRootChangeEventReason,
	SliderRootCommitEventDetails,
	SliderRootState,
	SliderThumbMetadata,
} from '../../../../slider/types.js';

export interface SliderRootContext {
	readonly active: number;
	readonly lastUsedThumbIndex: number;
	controlRef: { current: HTMLElement | null };
	readonly dragging: boolean;
	readonly disabled: boolean;
	validation: UseFieldValidationReturnValue;
	readonly format: Intl.NumberFormatOptions | undefined;
	handleInputChange: (valueInput: number, index: number, event: KeyboardEvent | Event) => void;
	readonly indicatorPosition: (number | undefined)[];
	readonly inset: boolean;
	readonly isArrayValue: boolean;
	readonly labelId?: string | undefined;
	readonly rootLabelId?: string | undefined;
	readonly largeStep: number;
	lastChangeReasonRef: { current: SliderRootChangeEventReason };
	readonly locale?: Intl.LocalesArgument | undefined;
	readonly max: number;
	readonly min: number;
	readonly minStepsBetweenValues: number;
	readonly form: string | undefined;
	readonly name: string | undefined;
	onValueCommitted: (
		newValue: number | readonly number[],
		data: SliderRootCommitEventDetails,
	) => void;
	readonly orientation: Orientation;
	pressedThumbCenterOffsetRef: { current: number | null };
	pressedThumbIndexRef: { current: number };
	pressedValuesRef: { current: readonly number[] | null };
	readonly renderBeforeHydration: boolean;
	registerFieldControlRef: (element: HTMLElement | null) => void;
	setActive: (index: number) => void;
	setDragging: (dragging: boolean) => void;
	setIndicatorPosition: (update: (prev: (number | undefined)[]) => (number | undefined)[]) => void;
	setLabelId: Dispatch<SetStateAction<string | undefined>>;
	setValue: (newValue: number | number[], details: SliderRootChangeEventDetails) => boolean;
	readonly state: SliderRootState;
	readonly step: number;
	readonly thumbCollisionBehavior: 'push' | 'swap' | 'none';
	readonly thumbMap: Map<Node, CompositeMetadata<SliderThumbMetadata>>;
	thumbRefs: { current: (HTMLElement | null)[] };
	readonly values: readonly number[];
}

const SliderRootContextKey = Symbol('SliderRootContext');

export function setSliderRootContext(value: SliderRootContext) {
	setContext(SliderRootContextKey, value);
}

export function useSliderRootContext() {
	const context = getContext<SliderRootContext | undefined>(SliderRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: SliderRootContext is missing. Slider parts must be placed within <Slider.Root>.',
		);
	}
	return context;
}
