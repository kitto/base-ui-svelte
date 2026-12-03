// The Svelte counterpart of Base UI's `useRenderElement` contract (packages/react/src/internals).
// Every part takes `render`, `class`, `style` and `ref`, and renders through render-element.svelte.
import type { Snippet } from 'svelte';
import type { ClassValue } from 'svelte/elements';
import type { StyleValue } from './merge-props.js';

/**
 * Props handed to a `render` snippet: attributes, handlers, the ref attachment and `children`.
 * Typed loosely so they spread onto any element, as Base UI's `render={(props) => <div {...props} />}`.
 */
// oxlint-disable-next-line typescript/no-explicit-any -- must spread onto any element's attributes
export type RenderProps = { [key: string | symbol]: any } & { children?: Snippet | undefined };

/**
 * Replaces the part's default element. A tag name (`'a'`) or a snippet that receives the props to
 * spread and the part's state. See PORTING.md, "Render snippet contract".
 */
export type RenderProp<State = Record<string, unknown>> =
	| keyof HTMLElementTagNameMap
	| (string & {})
	| Snippet<[props: RenderProps, state: State]>;

/** `class` as Svelte takes it, or a function of the part's state. */
export type ClassProp<State = Record<string, unknown>> =
	| ClassValue
	| ((state: State) => ClassValue | undefined)
	| undefined
	| null;

/** `style` as a CSS string or object, or a function of the part's state. */
export type StyleProp<State = Record<string, unknown>> =
	| StyleValue
	| ((state: State) => StyleValue | undefined)
	| undefined
	| null;

/** The props every element-rendering part accepts, as `BaseUIComponentProps` in Base UI. */
export interface BaseUIComponentProps<
	State = Record<string, unknown>,
	El extends Element = HTMLElement,
> {
	render?: RenderProp<State> | undefined;
	class?: ClassProp<State>;
	style?: StyleProp<State>;
	/** The rendered element. Bindable. */
	ref?: El | null | undefined;
}

export type StateAttributesMapping<State> = {
	[K in keyof State]?: (value: State[K]) => Record<string, string> | null;
};

// Ported from mui/base-ui packages/react/src/internals/getStateAttributesProps.ts @ v1.9.0
export function getStateAttributesProps<State extends object>(
	state: State,
	customMapping?: StateAttributesMapping<State>,
): Record<string, string> {
	const props: Record<string, string> = {};
	for (const key in state) {
		const value = state[key];
		if (customMapping && Object.prototype.hasOwnProperty.call(customMapping, key)) {
			const custom = customMapping[key]!(value);
			if (custom != null) Object.assign(props, custom);
			continue;
		}
		if (value === true) {
			props[`data-${key.toLowerCase()}`] = '';
		} else if (value) {
			props[`data-${key.toLowerCase()}`] = String(value);
		}
	}
	return props;
}

export function resolveClass<State>(value: ClassProp<State>, state: State): ClassValue | undefined {
	return typeof value === 'function' ? (value(state) ?? undefined) : (value ?? undefined);
}

export function resolveStyle<State>(value: StyleProp<State>, state: State): StyleValue | undefined {
	return typeof value === 'function' ? (value(state) ?? undefined) : (value ?? undefined);
}
