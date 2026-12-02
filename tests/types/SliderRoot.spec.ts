// Ported from mui/base-ui packages/react/src/slider/root/SliderRoot.spec.tsx @ v1.9.0 (the cases
// with an explicit generic, and the event narrowing). JSX props become a call of the component's
// function type, which takes the generic the same way. Checked by `pnpm check`; never run.
import { Slider } from '../../src/index.js';
import type { SliderRootProps } from '../../src/index.js';
import { REASONS } from '../../src/base/react/internals/reasons.js';
import { expectType } from './expectType.js';

declare const internals: Parameters<typeof Slider.Root>[0];

export function singleValueExplicitTypeAnnotation() {
	Slider.Root<number>(internals, {
		onValueChange: (v) => expectType<number, typeof v>(v),
	});
}

export function arrayValueExplicitTypeAnnotation() {
	Slider.Root<number[]>(internals, {
		onValueChange: (v) => expectType<number[], typeof v>(v),
	});
}

type SliderChangeHandler = NonNullable<SliderRootProps['onValueChange']>;
type SliderCommitHandler = NonNullable<SliderRootProps['onValueCommitted']>;

type SliderChangeDetails = Parameters<SliderChangeHandler>[1];

function assertSliderChange(details: SliderChangeDetails) {
	if (details.reason === REASONS.drag) {
		const event: PointerEvent | TouchEvent = details.event;
		void event;
		// @ts-expect-error pointer drag does not emit wheel events
		const wheelEvent: WheelEvent = details.event;
		void wheelEvent;
	}

	if (details.reason === REASONS.keyboard) {
		const event: KeyboardEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.trackPress) {
		const event: PointerEvent | MouseEvent | TouchEvent = details.event;
		void event;
	}
}

type SliderCommitDetails = Parameters<SliderCommitHandler>[1];

function assertSliderCommit(details: SliderCommitDetails) {
	if (details.reason === REASONS.drag) {
		const event: PointerEvent | TouchEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.inputChange) {
		const event: InputEvent | Event = details.event;
		void event;
	}
}

export const handleSliderChange: SliderChangeHandler = (v, details) => {
	expectType<number | readonly number[], typeof v>(v);
	assertSliderChange(details);
};

export const handleSliderCommit: SliderCommitHandler = (v, details) => {
	expectType<number | readonly number[], typeof v>(v);
	assertSliderCommit(details);
};

export function sliderReasonNarrowing() {
	Slider.Root(internals, {
		defaultValue: 25,
		onValueChange: handleSliderChange,
		onValueCommitted: handleSliderCommit,
	});
}
