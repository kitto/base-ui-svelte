// Svelte port of packages/react/src/combobox/positioner/ComboboxPositionerContext.tsx @ v1.9.0
// Svelte: the fields are getters over the positioner's state.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type ComboboxPositionerContext = Pick<
	UseAnchorPositioningReturnValue,
	| 'side'
	| 'align'
	| 'arrowRef'
	| 'arrowUncentered'
	| 'arrowStyles'
	| 'anchorHidden'
	| 'isPositioned'
>;

const ComboboxPositionerContextKey = Symbol('ComboboxPositionerContext');

export function setComboboxPositionerContext(value: ComboboxPositionerContext) {
	setContext(ComboboxPositionerContextKey, value);
}

export function useComboboxPositionerContext(optional?: false): ComboboxPositionerContext;
export function useComboboxPositionerContext(optional: true): ComboboxPositionerContext | undefined;
export function useComboboxPositionerContext(optional?: boolean) {
	const context = getContext<ComboboxPositionerContext | undefined>(ComboboxPositionerContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: <Combobox.Popup> and <Combobox.Arrow> must be used within the <Combobox.Positioner> component',
		);
	}
	return context;
}
