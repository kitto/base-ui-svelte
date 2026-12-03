// Ported from mui/base-ui packages/react/src/toggle-group/ToggleGroup.spec.tsx @ v1.9.0. JSX props
// become a call of the component's function type, which infers the generic the same way. Checked
// by `pnpm check`; never run.
import { ToggleGroup, type ToggleGroupProps } from '../../src/index.js';
import { expectType } from './expectType.js';

declare const internals: Parameters<typeof ToggleGroup>[0];

export const toggleDefaultValueReadonly = (value: NonNullable<ToggleGroupProps['defaultValue']>) =>
	expectType<readonly string[], typeof value>(value);

export const toggleValueReadonly = (value: NonNullable<ToggleGroupProps['value']>) =>
	expectType<readonly string[], typeof value>(value);

const values = ['a', 'b', 'c'];

export function inferredStringValues() {
	ToggleGroup(internals, {
		value: values,
		onValueChange: (value) => {
			expectType<string[], typeof value>(value);
		},
	});
}

const narrowedValues = ['a', 'b', 'c'] as const;
type ReadonlyValue = (typeof narrowedValues)[number];

export function inferredNarrowedValues() {
	ToggleGroup(internals, {
		value: narrowedValues,
		onValueChange: (value) => {
			expectType<ReadonlyValue[], typeof value>(value);
		},
	});
}
