// Stand-in for `@floating-ui/react-dom`, which Base UI wraps. Re-exports `@floating-ui/dom` and
// declares the `useFloating` option and return types that Base UI's signatures name. The Svelte
// `useFloating` itself lives in src/base/react/floating-ui-react/hooks.
import type {
	ComputePositionConfig,
	ComputePositionReturn,
	VirtualElement,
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
