// Ported from mui/base-ui packages/react/src/radio-group/RadioGroup.spec.tsx @ v1.9.0 (the cases
// with an explicit generic). JSX props become a call of the component's function type, which takes
// the generic the same way. Checked by `pnpm check`; never run.
import { RadioGroup } from '../../src/index.js';
import { expectType } from './expectType.js';

declare const internals: Parameters<typeof RadioGroup>[0];

const narrowedValues = ['a', 'b', 'c'] as const;
type NarrowedValue = (typeof narrowedValues)[number];
const narrowedIndex: number = 0;
const narrowedValue = narrowedValues[narrowedIndex];

export function explicitNarrowedGeneric() {
	RadioGroup<NarrowedValue>(internals, {
		value: narrowedValue,
		onValueChange: (value) => {
			expectType<NarrowedValue, typeof value>(value);
		},
	});
}

export function explicitNullableGeneric() {
	RadioGroup<string | null>(internals, {
		onValueChange: (value) => {
			expectType<string | null, typeof value>(value);
		},
	});
}
