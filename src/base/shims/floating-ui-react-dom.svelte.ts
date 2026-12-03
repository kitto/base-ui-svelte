// Svelte port of `useFloating` from `@floating-ui/react-dom` 2.1.9 (MIT, Floating UI).
// Options come through a getter. React's `useState` cells become `$state.raw`, its layout effects
// `useIsoLayoutEffect` with the same dependency lists. `update` is stable and reads the latest
// committed config, so the effect that calls it lists that config instead of `update` itself.
// The result is a getter-backed object. Call during component init.
import { flushSync, untrack } from 'svelte';
import { computePosition, type ComputePositionConfig } from '@floating-ui/dom';
import { useIsoLayoutEffect } from '../utils/useIsoLayoutEffect.svelte.js';
import type { ReferenceType } from '../react/floating-ui-react/types.js';
import type * as React from './react.js';
import type {
	UseFloatingData,
	UseFloatingOptions,
	UseFloatingReturn,
} from './floating-ui-react-dom.js';

// Fork of `fast-deep-equal` that only does the comparisons we need and compares
// functions
export function deepEqual(a: any, b: any): boolean {
	if (a === b) {
		return true;
	}

	if (typeof a !== typeof b) {
		return false;
	}

	if (typeof a === 'function' && a.toString() === b.toString()) {
		return true;
	}

	let length: number;
	let i: number;
	let keys: string[];

	if (a && b && typeof a === 'object') {
		if (Array.isArray(a)) {
			length = a.length;
			if (length !== b.length) return false;
			for (i = length; i-- !== 0;) {
				if (!deepEqual(a[i], b[i])) {
					return false;
				}
			}

			return true;
		}

		keys = Object.keys(a);
		length = keys.length;
		if (length !== Object.keys(b).length) {
			return false;
		}

		for (i = length; i-- !== 0;) {
			if (!{}.hasOwnProperty.call(b, keys[i]!)) {
				return false;
			}
		}

		for (i = length; i-- !== 0;) {
			const key = keys[i]!;
			if (!deepEqual(a[key], b[key])) {
				return false;
			}
		}

		return true;
	}

	// eslint-disable-next-line no-self-compare
	return a !== a && b !== b;
}

function getDPR(element: Element): number {
	if (typeof window === 'undefined') {
		return 1;
	}
	const win = element.ownerDocument.defaultView || window;
	return win.devicePixelRatio || 1;
}

function roundByDPR(element: Element, value: number) {
	const dpr = getDPR(element);
	return Math.round(value * dpr) / dpr;
}

/**
 * Provides data to position a floating element.
 * @see https://floating-ui.com/docs/useFloating
 */
export function useFloating<RT extends ReferenceType = ReferenceType>(
	getOptions: () => UseFloatingOptions = () => ({}),
): UseFloatingReturn<RT> {
	const options = $derived(getOptions());
	const placement = $derived(options.placement ?? 'bottom');
	const strategy = $derived(options.strategy ?? 'absolute');
	const transform = $derived(options.transform ?? true);
	const externalReference = $derived(options.elements?.reference);
	const externalFloating = $derived(options.elements?.floating);
	const open = $derived(options.open);
	const hasWhileElementsMounted = $derived(options.whileElementsMounted != null);

	let data = $state.raw<UseFloatingData>({
		x: 0,
		y: 0,
		strategy: untrack(() => strategy),
		placement: untrack(() => placement),
		middlewareData: {},
		isPositioned: false,
	});

	// React keeps the previous middleware array while the new one is deeply equal.
	let latestMiddlewareCache = untrack(() => options.middleware ?? []);
	const latestMiddleware = $derived.by(() => {
		const middleware = options.middleware ?? [];
		if (!deepEqual(latestMiddlewareCache, middleware)) {
			latestMiddlewareCache = middleware;
		}
		return latestMiddlewareCache;
	});

	let reference = $state.raw<RT | null>(null);
	let floating = $state.raw<HTMLElement | null>(null);

	const referenceRef: React.RefObject<RT | null> = { current: null };
	const floatingRef: React.RefObject<HTMLElement | null> = { current: null };
	const dataRef = { current: untrack(() => data) };
	const isMountedRef = { current: false };

	function setReference(node: RT | null) {
		if (node !== referenceRef.current) {
			referenceRef.current = node;
			reference = node;
		}
	}

	function setFloating(node: HTMLElement | null) {
		if (node !== floatingRef.current) {
			floatingRef.current = node;
			floating = node;
		}
	}

	const referenceEl = $derived((externalReference as RT | null | undefined) || reference);
	const floatingEl = $derived(externalFloating || floating);

	function update() {
		if (!referenceRef.current || !floatingRef.current) {
			return;
		}

		const config: ComputePositionConfig = untrack(() => ({
			placement,
			strategy,
			middleware: latestMiddleware,
		}));

		const platform = untrack(() => options.platform);
		if (platform) {
			config.platform = platform;
		}

		computePosition(referenceRef.current, floatingRef.current, config).then((computed) => {
			// Svelte: reading `open` after unmount reads a destroyed derived. React reads it and then
			// drops the result below, so returning first is the same outcome.
			if (!isMountedRef.current) {
				return;
			}
			const fullData = {
				...computed,
				// The floating element's position may be recomputed while it's closed
				// but still mounted (such as when transitioning out). To ensure
				// `isPositioned` will be `false` initially on the next open, avoid
				// setting it to `true` when `open === false` (must be specified).
				isPositioned: untrack(() => open) !== false,
			};
			if (!deepEqual(dataRef.current, fullData)) {
				dataRef.current = fullData;
				data = fullData;
				flushSync();
			}
		});
	}

	useIsoLayoutEffect(
		() => {
			if (open === false && dataRef.current.isPositioned) {
				dataRef.current.isPositioned = false;
				data = { ...data, isPositioned: false };
			}
		},
		() => [open],
	);

	useIsoLayoutEffect(
		() => {
			isMountedRef.current = true;
			return () => {
				isMountedRef.current = false;
			};
		},
		() => [],
	);

	useIsoLayoutEffect(
		() => {
			if (referenceEl) referenceRef.current = referenceEl;
			if (floatingEl) floatingRef.current = floatingEl;

			if (referenceEl && floatingEl) {
				const whileElementsMounted = options.whileElementsMounted;
				if (whileElementsMounted) {
					return whileElementsMounted(referenceEl, floatingEl, update);
				}

				update();
			}
			return undefined;
		},
		// `update` changes with these in React.
		() => [referenceEl, floatingEl, latestMiddleware, placement, strategy, hasWhileElementsMounted],
	);

	const refs = {
		reference: referenceRef,
		floating: floatingRef,
		setReference,
		setFloating,
	};

	const elements = $derived({ reference: referenceEl, floating: floatingEl });

	const floatingStyles = $derived.by((): React.CSSProperties => {
		const initialStyles = {
			position: strategy,
			left: 0,
			top: 0,
		};

		if (!elements.floating) {
			return initialStyles;
		}

		const x = roundByDPR(elements.floating, data.x);
		const y = roundByDPR(elements.floating, data.y);

		if (transform) {
			return {
				...initialStyles,
				transform: `translate(${x}px, ${y}px)`,
				...(getDPR(elements.floating) >= 1.5 && { willChange: 'transform' }),
			};
		}

		return {
			position: strategy,
			left: x,
			top: y,
		};
	});

	return {
		get x() {
			return data.x;
		},
		get y() {
			return data.y;
		},
		get strategy() {
			return data.strategy;
		},
		get placement() {
			return data.placement;
		},
		get middlewareData() {
			return data.middlewareData;
		},
		get isPositioned() {
			return data.isPositioned;
		},
		update,
		refs,
		get elements() {
			return elements;
		},
		get floatingStyles() {
			return floatingStyles;
		},
	} as UseFloatingReturn<RT>;
}
