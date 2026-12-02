// Ported from mui/base-ui packages/react/src/meter/root/MeterRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';

export type MeterRootContext = {
	readonly formattedValue: string;
	readonly percentageValue: number;
	readonly value: number;
	setLabelId: Dispatch<SetStateAction<string | undefined>>;
};

const MeterRootContextKey = Symbol('MeterRootContext');

export function setMeterRootContext(value: MeterRootContext) {
	setContext(MeterRootContextKey, value);
}

export function useMeterRootContext() {
	const context = getContext<MeterRootContext | undefined>(MeterRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: MeterRootContext is missing. Meter parts must be placed within <Meter.Root>.',
		);
	}

	return context;
}
