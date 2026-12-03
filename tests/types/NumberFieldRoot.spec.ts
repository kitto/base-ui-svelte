// Ported from mui/base-ui packages/react/src/number-field/root/NumberFieldRoot.spec.tsx @ v1.9.0.
// JSX props become a call of the component's function type. Checked by `pnpm check`; never run.
import { NumberField } from '../../src/index.js';
import type { NumberFieldRootProps } from '../../src/index.js';
import { REASONS } from '../../src/base/react/internals/reasons.js';
import { expectType } from './expectType.js';

declare const internals: Parameters<typeof NumberField.Root>[0];

type NumberFieldChangeHandler = NonNullable<NumberFieldRootProps['onValueChange']>;
type NumberFieldCommitHandler = NonNullable<NumberFieldRootProps['onValueCommitted']>;

type NumberFieldChangeDetails = Parameters<NumberFieldChangeHandler>[1];
type NumberFieldWheelEvent = Extract<
	NumberFieldChangeDetails,
	{ reason: typeof REASONS.wheel }
>['event'];

expectType<WheelEvent, NumberFieldWheelEvent>(null as unknown as NumberFieldWheelEvent);

function assertNumberFieldChange(details: NumberFieldChangeDetails) {
	if (details.reason === REASONS.wheel) {
		const wheelEvent: WheelEvent = details.event;
		void wheelEvent;
		// @ts-expect-error wheel details should not expose pointer events
		const pointerEvent: PointerEvent = details.event;
		void pointerEvent;
	}

	if (details.reason === REASONS.incrementPress) {
		const event: PointerEvent | MouseEvent | TouchEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.inputClear) {
		const event: InputEvent | FocusEvent | Event = details.event;
		void event;
		// @ts-expect-error keyboard events are not emitted for input-clear
		const keyboardEvent: KeyboardEvent = details.event;
		void keyboardEvent;
	}
}

type NumberFieldCommitDetails = Parameters<NumberFieldCommitHandler>[1];

function assertNumberFieldCommit(details: NumberFieldCommitDetails) {
	if (details.reason === REASONS.wheel) {
		const event: WheelEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.scrub) {
		const event: PointerEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.inputClear) {
		const event: InputEvent | FocusEvent | Event = details.event;
		void event;
	}
}

const handleNumberFieldChange: NumberFieldChangeHandler = (value, details) => {
	expectType<number | null, typeof value>(value);
	assertNumberFieldChange(details);
};

const handleNumberFieldCommit: NumberFieldCommitHandler = (value, details) => {
	expectType<number | null, typeof value>(value);
	assertNumberFieldCommit(details);
};

export function numberFieldEventNarrowing() {
	NumberField.Root(internals, {
		defaultValue: 0,
		onValueChange: handleNumberFieldChange,
		onValueCommitted: handleNumberFieldCommit,
	});
}
