// Ported from mui/base-ui packages/react/src/internals/useValueChanged.ts @ v1.9.0
// Svelte: `value` is a getter. Call during component init.
import { untrack } from 'svelte';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';

export function useValueChanged<T>(value: () => T, onChange: (previousValue: T) => void) {
	let previous = untrack(value);

	useIsoLayoutEffect(
		() => {
			const current = untrack(value);
			if (previous !== current) {
				onChange(previous);
			}

			previous = current;
		},
		() => [value()],
	);
}
