// Stand-in for `@floating-ui/react-dom` 2.1.9 (MIT, Floating UI), which Base UI wraps. Re-exports
// `@floating-ui/dom`, declares the `useFloating` option and return types that Base UI's signatures
// name, and ports its middleware wrappers, which carry `[options, deps]` so `useFloating` can tell
// when a middleware changed. The Svelte `useFloating` is in `floating-ui-react-dom.svelte.ts`.
import {
	arrow as arrowCore,
	autoPlacement as autoPlacementCore,
	flip as flipCore,
	hide as hideCore,
	inline as inlineCore,
	limitShift as limitShiftCore,
	offset as offsetCore,
	shift as shiftCore,
	size as sizeCore,
	type ArrowOptions,
	type AutoPlacementOptions,
	type ComputePositionConfig,
	type ComputePositionReturn,
	type Derivable,
	type FlipOptions,
	type HideOptions,
	type InlineOptions,
	type LimitShiftOptions,
	type Middleware,
	type OffsetOptions,
	type ShiftOptions,
	type SizeOptions,
	type VirtualElement,
} from '@floating-ui/dom';
import type * as React from './react.js';

export * from '@floating-ui/dom';

type Prettify<T> = { [K in keyof T]: T[K] } & {};
type ReferenceType = Element | VirtualElement;

export type UseFloatingOptions<RT extends ReferenceType = ReferenceType> = Prettify<
	Partial<ComputePositionConfig> & {
		whileElementsMounted?:
			| ((reference: RT, floating: HTMLElement, update: () => void) => () => void)
			| undefined;
		elements?: { reference?: RT | null | undefined; floating?: HTMLElement | null | undefined };
		open?: boolean | undefined;
		transform?: boolean | undefined;
	}
>;

export type UseFloatingData = Prettify<ComputePositionReturn & { isPositioned: boolean }>;

export type UseFloatingReturn<RT extends ReferenceType = ReferenceType> = Prettify<
	UseFloatingData & {
		update: () => void;
		floatingStyles: React.CSSProperties;
		refs: {
			reference: React.RefObject<RT | null>;
			floating: React.RefObject<HTMLElement | null>;
			setReference: (node: RT | null) => void;
			setFloating: (node: HTMLElement | null) => void;
		};
		elements: { reference: RT | null; floating: HTMLElement | null };
	}
>;

type Deps = React.DependencyList | undefined;

/**
 * Positions an inner element of the floating element so that it appears centered to the
 * reference element. Accepts a ref object as the element.
 */
export const arrow = (
	options:
		| (Omit<ArrowOptions, 'element'> & { element: any })
		| Derivable<Omit<ArrowOptions, 'element'> & { element: any }>,
	deps?: Deps,
): Middleware => {
	function isRef(value: unknown): value is { current: any } {
		return {}.hasOwnProperty.call(value, 'current');
	}
	return {
		name: 'arrow',
		options: [options, deps],
		fn(state) {
			const { element, padding } = typeof options === 'function' ? options(state) : options;
			if (element && isRef(element)) {
				if (element.current != null) {
					return arrowCore({ element: element.current, padding }).fn(state);
				}
				return {};
			}
			if (element) {
				return arrowCore({ element, padding }).fn(state);
			}
			return {};
		},
	};
};

export const offset = (options?: OffsetOptions, deps?: Deps): Middleware => {
	const result = offsetCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};

export const shift = (
	options?: ShiftOptions | Derivable<ShiftOptions>,
	deps?: Deps,
): Middleware => {
	const result = shiftCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};

export const limitShift = (
	options?: LimitShiftOptions | Derivable<LimitShiftOptions>,
	deps?: Deps,
): ReturnType<typeof limitShiftCore> => {
	const result = limitShiftCore(options);
	return { fn: result.fn, options: [options, deps] };
};

export const flip = (options?: FlipOptions | Derivable<FlipOptions>, deps?: Deps): Middleware => {
	const result = flipCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};

export const size = (options?: SizeOptions | Derivable<SizeOptions>, deps?: Deps): Middleware => {
	const result = sizeCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};

export const autoPlacement = (
	options?: AutoPlacementOptions | Derivable<AutoPlacementOptions>,
	deps?: Deps,
): Middleware => {
	const result = autoPlacementCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};

export const hide = (options?: HideOptions | Derivable<HideOptions>, deps?: Deps): Middleware => {
	const result = hideCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};

export const inline = (
	options?: InlineOptions | Derivable<InlineOptions>,
	deps?: Deps,
): Middleware => {
	const result = inlineCore(options);
	return { name: result.name, fn: result.fn, options: [options, deps] };
};
