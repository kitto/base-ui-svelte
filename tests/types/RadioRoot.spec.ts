// Ported from mui/base-ui packages/react/src/radio/root/RadioRoot.spec.tsx @ v1.9.0 (the cases
// with an explicit generic). JSX props become a call of the component's function type, which takes
// the generic the same way. Checked by `pnpm check`; never run.
import { Radio } from '../../src/index.js';

declare const internals: Parameters<typeof Radio.Root>[0];

export function explicitNullableGeneric() {
	Radio.Root<string | null>(internals, { value: null });
}

export function valueMustMatchExplicitGeneric() {
	// @ts-expect-error value must match explicit generic type
	Radio.Root<'a' | 'b'>(internals, { value: 'c' });
}
