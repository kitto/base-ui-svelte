// Ported from mui/base-ui packages/react/src/accordion/root/AccordionRoot.spec.tsx @ v1.9.0 (the
// cases with an explicit generic). JSX props become a call of the component's function type, which
// takes the generic the same way. Checked by `pnpm check`; never run.
import { Accordion } from '../../src/index.js';
import type { AccordionRootProps } from '../../src/index.js';
import { expectType } from './expectType.js';

declare const internals: Parameters<typeof Accordion.Root>[0];

const nullableValues: (string | null)[] = ['a', null];

export function explicitUnionGeneric() {
	Accordion.Root<'a' | 'b'>(internals, { value: ['a'] });

	Accordion.Root<'a' | 'b'>(internals, {
		onValueChange: (value) => {
			expectType<('a' | 'b')[], typeof value>(value);
		},
	});
}

export function explicitNullableGeneric() {
	Accordion.Root<string | null>(internals, {
		value: nullableValues,
		onValueChange: (value) => {
			expectType<(string | null)[], typeof value>(value);
		},
	});
}

export function valueMustMatchGeneric() {
	// @ts-expect-error value must match explicit generic type
	Accordion.Root<'a' | 'b'>(internals, { value: ['c'] });
}

type AccordionChangeHandler = NonNullable<AccordionRootProps<'a'>['onValueChange']>;

export function typedHandler() {
	const handleValueChange: AccordionChangeHandler = (value) => {
		expectType<'a'[], typeof value>(value);
	};

	Accordion.Root<'a'>(internals, { onValueChange: handleValueChange });
}

export function wrapper<Value>(props: AccordionRootProps<Value>) {
	return Accordion.Root<Value>(internals, props);
}
