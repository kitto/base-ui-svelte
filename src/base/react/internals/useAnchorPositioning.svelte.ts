// Ported from mui/base-ui packages/react/src/internals/useAnchorPositioning.ts @ v1.9.0
// Svelte: parameters come through a getter. The middleware array is a `$derived`; `useFloating`
// keeps the previous array while the new one is deeply equal, as in React. `useMemo` values
// become `$derived` and the result is getter-backed. The render-time `setMountPlacement(null)`
// becomes a derived reset plus an effect that clears the stored placement. Call during init.
import { untrack } from 'svelte';
import { getSide, getAlignment, getSideAxis } from '@floating-ui/utils';
import type { Rect } from '@floating-ui/utils';
import { ownerDocument, ownerWindow } from '../../utils/owner.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useValueAsRef } from '../../utils/useValueAsRef.svelte.js';
import type * as React from '../../shims/react.js';
import {
	autoUpdate,
	flip,
	limitShift,
	offset,
	shift as floatingShift,
	size,
} from '../floating-ui-react/types.js';
import type {
	UseFloatingOptions,
	UseFloatingReturn,
	Placement,
	FloatingRootContext,
	VirtualElement,
	Padding,
	FloatingContext,
	Side as PhysicalSide,
	MiddlewareState,
	AutoUpdateOptions,
	Middleware,
} from '../floating-ui-react/types.js';
import type { FloatingTreeStore } from '../floating-ui-react/components/FloatingTreeStore.js';
import type { FloatingRootStore } from '../floating-ui-react/components/FloatingRootStore.js';
import { useBaseUIFloating } from '../floating-ui-react/hooks/useFloating.svelte.js';
import { useDirection } from './direction-context/DirectionContext.svelte.js';
import { arrow } from '../floating-ui-react/middleware/arrow.js';
import { hide } from '../utils/hideMiddleware.js';
import { DEFAULT_SIDES } from '../utils/adaptiveOriginConstants.js';
import * as CommonPositionerCssVars from '../utils/CommonPositionerCssVars.js';

const AVAILABLE_WIDTH_VAR = CommonPositionerCssVars.availableWidth;
const AVAILABLE_HEIGHT_VAR = CommonPositionerCssVars.availableHeight;

// Stands in for the stable callback Base UI lists as a dependency when `anchor` is a function.
const ANCHOR_FUNCTION_DEP = {};

function getLogicalSide(sideParam: Side, renderedSide: PhysicalSide, isRtl: boolean): Side {
	const isLogicalSideParam = sideParam === 'inline-start' || sideParam === 'inline-end';
	const logicalRight = isRtl ? 'inline-start' : 'inline-end';
	const logicalLeft = isRtl ? 'inline-end' : 'inline-start';
	return (
		{
			top: 'top',
			right: isLogicalSideParam ? logicalRight : 'right',
			bottom: 'bottom',
			left: isLogicalSideParam ? logicalLeft : 'left',
		} satisfies Record<PhysicalSide, Side>
	)[renderedSide];
}

function getOffsetData(state: MiddlewareState, sideParam: Side, isRtl: boolean) {
	const { rects, placement } = state;
	const data = {
		side: getLogicalSide(sideParam, getSide(placement), isRtl),
		align: getAlignment(placement) || 'center',
		anchor: { width: rects.reference.width, height: rects.reference.height },
		positioner: { width: rects.floating.width, height: rects.floating.height },
	} as const;
	return data;
}

export type Side = 'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start';
export type Align = 'start' | 'center' | 'end';
export type Boundary = 'clipping-ancestors' | Element | Element[] | Rect;
export type OffsetFunction = (data: {
	side: Side;
	align: Align;
	anchor: { width: number; height: number };
	positioner: { width: number; height: number };
}) => number;

interface SideFlipMode {
	/**
	 * How to avoid collisions on the side axis.
	 * - `'flip'`: If there is not enough space, place the popup on the opposite side.
	 * - `'none'`: Keep the preferred side even if it overflows.
	 */
	side?: 'flip' | 'none' | undefined;
	/**
	 * How to avoid collisions on the align axis.
	 * - `'flip'`: If there is not enough space, swap `'start'` and `'end'` alignment.
	 * - `'shift'`: Keep the alignment and shift the popup to fit within the boundary.
	 * - `'none'`: Keep the preferred alignment even if it overflows.
	 */
	align?: 'flip' | 'shift' | 'none' | undefined;
	/**
	 * If both sides on the preferred axis do not fit, determines whether to fallback
	 * to a side on the perpendicular axis and which logical side to prefer.
	 * - `'start'`: Prefer the logical start side on the perpendicular axis.
	 * - `'end'`: Prefer the logical end side on the perpendicular axis.
	 * - `'none'`: Do not fallback to the perpendicular axis.
	 */
	fallbackAxisSide?: 'start' | 'end' | 'none' | undefined;
}

interface SideShiftMode {
	/**
	 * How to avoid collisions on the side axis.
	 * - `'shift'`: Keep the preferred side and shift the popup to fit within the boundary.
	 * - `'none'`: Keep the preferred side even if it overflows.
	 */
	side?: 'shift' | 'none' | undefined;
	/**
	 * How to avoid collisions on the align axis.
	 * - `'shift'`: Keep the alignment and shift the popup to fit within the boundary.
	 * - `'none'`: Keep the preferred alignment even if it overflows.
	 */
	align?: 'shift' | 'none' | undefined;
	/**
	 * If both sides on the preferred axis do not fit, determines whether to fallback
	 * to a side on the perpendicular axis and which logical side to prefer.
	 * - `'start'`: Prefer the logical start side on the perpendicular axis.
	 * - `'end'`: Prefer the logical end side on the perpendicular axis.
	 * - `'none'`: Do not fallback to the perpendicular axis.
	 */
	fallbackAxisSide?: 'start' | 'end' | 'none' | undefined;
}

export type CollisionAvoidance = SideFlipMode | SideShiftMode;

type UseFloatingHook = (
	getOptions: () => UseFloatingOptions & { rootContext: FloatingRootStore },
) => UseFloatingReturn;

/**
 * Provides standardized anchor positioning behavior for floating elements. Wraps Floating UI's
 * `useFloating` hook.
 */
export function useAnchorPositioning(
	getParams: () => UseAnchorPositioningParameters & { floatingRootContext: FloatingRootContext },
): UseAnchorPositioningReturnValue {
	return useAnchorPositioningWithHook(getParams, useBaseUIFloating as UseFloatingHook);
}

function resolveParams(params: UseAnchorPositioningParameters) {
	return {
		...params,
		positionMethod: params.positionMethod ?? 'absolute',
		sideParam: params.side ?? 'bottom',
		sideOffset: params.sideOffset ?? 0,
		align: params.align ?? 'center',
		alignOffset: params.alignOffset ?? 0,
		collisionPaddingParam: params.collisionPadding ?? 5,
		sticky: params.sticky ?? false,
		arrowPadding: params.arrowPadding ?? 5,
		disableAnchorTracking: params.disableAnchorTracking ?? false,
		keepMounted: params.keepMounted ?? false,
		lazyFlip: params.lazyFlip ?? false,
	};
}

export function useAnchorPositioningWithHook(
	getParams: () => UseAnchorPositioningParameters,
	useFloatingHook: UseFloatingHook,
): UseAnchorPositioningReturnValue {
	const params = $derived(resolveParams(getParams()));
	const sideParam = $derived(params.sideParam);
	const mounted = $derived(params.mounted);
	const keepMounted = $derived(params.keepMounted);
	const floatingRootContext = $derived(params.floatingRootContext);
	const positionMethod = $derived(params.positionMethod);
	const adaptiveOrigin = $derived(params.adaptiveOrigin);
	const lazyFlip = $derived(params.lazyFlip);

	const collisionAvoidanceSide = $derived(params.collisionAvoidance.side || 'flip');
	const collisionAvoidanceAlign = $derived(params.collisionAvoidance.align || 'flip');
	const collisionAvoidanceFallbackAxisSide = $derived(
		params.collisionAvoidance.fallbackAxisSide || 'end',
	);
	const shiftCrossAxis = $derived(params.shift?.crossAxis ?? false);
	const shiftRootBoundary = $derived(params.shift?.rootBoundary);

	const anchorDep = $derived(
		typeof params.anchor === 'function' ? ANCHOR_FUNCTION_DEP : params.anchor,
	);
	const anchorValueRef = useValueAsRef(() => params.anchor);
	const mountedRef = useValueAsRef(() => mounted);

	const direction = useDirection();
	const isRtl = $derived(direction() === 'rtl');

	let storedMountPlacement = $state.raw<Placement | null>(null);
	const mountPlacement = $derived(mounted ? storedMountPlacement : null);

	$effect.pre(() => {
		if (!mounted && untrack(() => storedMountPlacement) !== null) {
			storedMountPlacement = null;
		}
	});

	const lockAlign = $derived(lazyFlip === 'placement');
	const mountSide = $derived(mountPlacement ? getSide(mountPlacement) : null);
	const mountAlign = $derived(
		mountPlacement && lockAlign ? getAlignment(mountPlacement) || 'center' : null,
	);
	const side = $derived(
		mountSide ||
			(
				{
					top: 'top',
					right: 'right',
					bottom: 'bottom',
					left: 'left',
					'inline-end': isRtl ? 'left' : 'right',
					'inline-start': isRtl ? 'right' : 'left',
				} satisfies Record<Side, PhysicalSide>
			)[sideParam],
	);

	const placementAlign = $derived(mountAlign || params.align);
	const placement = $derived(
		placementAlign === 'center' ? side : (`${side}-${placementAlign}` as Placement),
	);

	const collisionPadding = $derived.by(() => {
		let padding = params.collisionPaddingParam as {
			top: number;
			right: number;
			bottom: number;
			left: number;
		};

		if (typeof padding === 'number') {
			padding = {
				top: padding,
				right: padding,
				bottom: padding,
				left: padding,
			};
		} else if (padding) {
			padding = {
				top: padding.top || 0,
				right: padding.right || 0,
				bottom: padding.bottom || 0,
				left: padding.left || 0,
			};
		}
		return padding;
	});

	// Using a ref assumes that the arrow element is always present in the DOM for the lifetime of the
	// popup. If this assumption ends up being false, we can switch to state to manage the arrow's
	// presence.
	const arrowRef: React.RefObject<Element | null> = { current: null };

	// Keep these reactive if they're not functions
	const sideOffsetRef = useValueAsRef(() => params.sideOffset);
	const alignOffsetRef = useValueAsRef(() => params.alignOffset);

	const shiftDisabled = $derived(
		collisionAvoidanceAlign === 'none' && collisionAvoidanceSide !== 'shift',
	);
	const crossAxisShiftEnabled = $derived(
		!shiftDisabled && (params.sticky || shiftCrossAxis || collisionAvoidanceSide === 'shift'),
	);

	const middleware = $derived.by(() => {
		const {
			sideOffset,
			alignOffset,
			collisionBoundary,
			sticky,
			arrowPadding,
			inline: inlineMiddleware,
		} = params;
		const sideOffsetDep = typeof sideOffset !== 'function' ? sideOffset : 0;
		const alignOffsetDep = typeof alignOffset !== 'function' ? alignOffset : 0;
		const rtl = isRtl;
		const sideParamValue = sideParam;
		const padding = collisionPadding;
		const crossAxisShift = crossAxisShiftEnabled;

		// Create a bias to the preferred side.
		// On iOS, when the mobile software keyboard opens, the input is exactly centered
		// in the viewport, but this can cause it to flip to the top undesirably.
		// The bias is only applied to `flip()` so it doesn't shift the resting position
		// computed by `shift()` and `size()` away from the requested `collisionPadding`.
		const bias = 1;
		const biasTop = sideParamValue === 'bottom' ? bias : 0;
		const biasBottom = sideParamValue === 'top' ? bias : 0;
		const biasLeft = sideParamValue === 'right' ? bias : 0;
		const biasRight = sideParamValue === 'left' ? bias : 0;

		const commonCollisionProps = {
			boundary:
				collisionBoundary === 'clipping-ancestors' ? 'clippingAncestors' : collisionBoundary,
			padding,
		} as const;

		const result: UseFloatingOptions['middleware'] = [];

		if (inlineMiddleware) {
			result.push(inlineMiddleware);
		}

		result.push(
			offset(
				(state) => {
					const data = getOffsetData(state, sideParamValue, rtl);

					const sideAxis =
						typeof sideOffsetRef.current === 'function'
							? sideOffsetRef.current(data)
							: sideOffsetRef.current;
					const alignAxis =
						typeof alignOffsetRef.current === 'function'
							? alignOffsetRef.current(data)
							: alignOffsetRef.current;

					return {
						mainAxis: sideAxis,
						crossAxis: alignAxis,
						alignmentAxis: alignAxis,
					};
				},
				[sideOffsetDep, alignOffsetDep, rtl, sideParamValue],
			),
		);

		const flipMiddleware =
			collisionAvoidanceSide === 'none'
				? null
				: flip({
						...commonCollisionProps,
						// Ensure the popup flips if it's been limited by its --available-height and it resizes.
						// Since the size() padding is smaller than the flip() padding, flip() will take precedence.
						padding: {
							top: padding.top + bias + biasTop,
							right: padding.right + bias + biasRight,
							bottom: padding.bottom + bias + biasBottom,
							left: padding.left + bias + biasLeft,
						},
						mainAxis: !shiftCrossAxis && collisionAvoidanceSide === 'flip',
						crossAxis: collisionAvoidanceAlign === 'flip' ? 'alignment' : false,
						fallbackAxisSideDirection: collisionAvoidanceFallbackAxisSide,
					});
		const shiftMiddleware = shiftDisabled
			? null
			: floatingShift(
					{
						...commonCollisionProps,
						// Use the Layout Viewport to avoid shifting around when pinch-zooming.
						rootBoundary: shiftRootBoundary,
						mainAxis: collisionAvoidanceAlign !== 'none',
						crossAxis: crossAxisShift,
						limiter:
							sticky || shiftCrossAxis
								? undefined
								: limitShift((limitData) => {
										if (!arrowRef.current) {
											return {};
										}
										const { width, height } = arrowRef.current.getBoundingClientRect();
										const sideAxis = getSideAxis(getSide(limitData.placement));
										const arrowSize = sideAxis === 'y' ? width : height;
										const offsetAmount =
											sideAxis === 'y'
												? padding.left + padding.right
												: padding.top + padding.bottom;
										return {
											offset: arrowSize / 2 + offsetAmount / 2,
										};
									}),
					},
					[
						commonCollisionProps,
						sticky,
						shiftCrossAxis,
						shiftRootBoundary,
						padding,
						collisionAvoidanceAlign,
					],
				);

		// https://floating-ui.com/docs/flip#combining-with-shift
		// Keyed on the alignment actually being requested, not the raw prop: a locked alignment can
		// differ from `align`, and the ordering has to match the placement that is asked for.
		if (
			collisionAvoidanceSide === 'shift' ||
			collisionAvoidanceAlign === 'shift' ||
			placementAlign === 'center'
		) {
			result.push(shiftMiddleware, flipMiddleware);
		} else {
			result.push(flipMiddleware, shiftMiddleware);
		}

		result.push(
			size({
				...commonCollisionProps,
				apply({ elements: { floating }, availableWidth, availableHeight, rects }) {
					if (!mountedRef.current) {
						return;
					}

					const floatingStyle = floating.style;
					floatingStyle.setProperty(AVAILABLE_WIDTH_VAR, `${availableWidth}px`);
					floatingStyle.setProperty(AVAILABLE_HEIGHT_VAR, `${availableHeight}px`);

					// Snap anchor dimensions to device pixels to ensure the popup's visual width matches the anchor's one.
					const dpr = ownerWindow(floating).devicePixelRatio || 1;
					const { x, y, width, height } = rects.reference;
					const anchorWidth = (Math.round((x + width) * dpr) - Math.round(x * dpr)) / dpr;
					const anchorHeight = (Math.round((y + height) * dpr) - Math.round(y * dpr)) / dpr;

					floatingStyle.setProperty(CommonPositionerCssVars.anchorWidth, `${anchorWidth}px`);
					floatingStyle.setProperty(CommonPositionerCssVars.anchorHeight, `${anchorHeight}px`);
				},
			}),
			arrow(
				(state) => ({
					// `transform-origin` calculations rely on an element existing. If the arrow hasn't been set,
					// we'll create a fake element.
					element: arrowRef.current || ownerDocument(state.elements.floating).createElement('div'),
					// No padding for the fake arrow: it would displace aligned popups on narrow anchors.
					padding: arrowRef.current ? arrowPadding : 0,
				}),
				[arrowPadding],
			),
			{
				name: 'transformOrigin',
				fn(state) {
					const {
						elements: { floating },
						middlewareData,
						placement: renderedPlacement,
						platform,
						rects,
						y,
					} = state;

					const renderedSide = getSide(renderedPlacement);
					const renderedAlign = getAlignment(renderedPlacement);
					const isVertical = getSideAxis(renderedSide) === 'y';
					const arrowEl = arrowRef.current;

					const sideOffsetValue =
						typeof sideOffset === 'function'
							? sideOffset(getOffsetData(state, sideParamValue, rtl))
							: sideOffset;

					// An aligned arrowless popup grows from its aligned edge, until a shift (beyond subpixel)
					// breaks its alignment with the anchor. Everything else grows from the arrow, real or fake.
					let crossOrigin: string;
					if (
						!arrowEl &&
						renderedAlign &&
						Math.abs(isVertical ? middlewareData.shift?.x || 0 : middlewareData.shift?.y || 0) <= 1
					) {
						// The platform direction, not `isRtl`: it must match what Floating UI placed with.
						crossOrigin =
							(renderedAlign === 'start') === (isVertical && platform.isRTL?.(floating) === true)
								? '100%'
								: '0%';
					} else {
						const arrowOffset = isVertical
							? middlewareData.arrow?.x || 0
							: middlewareData.arrow?.y || 0;
						const arrowSize = isVertical ? arrowEl?.clientWidth || 0 : arrowEl?.clientHeight || 0;
						crossOrigin = `${arrowOffset + arrowSize / 2}px`;
					}

					// Side axis: the anchor-facing edge, or the anchor's center when the popup overlaps it.
					let sideOrigin =
						renderedSide === 'top' || renderedSide === 'left'
							? `calc(100% + ${sideOffsetValue}px)`
							: `${-sideOffsetValue}px`;
					if (
						crossAxisShift &&
						isVertical &&
						Math.abs(middlewareData.shift?.y || 0) > sideOffsetValue
					) {
						sideOrigin = `${rects.reference.y + rects.reference.height / 2 - y}px`;
					}

					floating.style.setProperty(
						CommonPositionerCssVars.transformOrigin,
						isVertical ? `${crossOrigin} ${sideOrigin}` : `${sideOrigin} ${crossOrigin}`,
					);

					return {};
				},
			},
			hide,
			adaptiveOrigin,
		);

		return result;
	});

	useIsoLayoutEffect(
		() => {
			// Ensure positioning doesn't run initially for `keepMounted` elements that
			// aren't initially open.
			if (!mounted && floatingRootContext) {
				floatingRootContext.update({
					referenceElement: null,
					floatingElement: null,
					domReferenceElement: null,
					positionReference: null,
				});
			}
		},
		() => [mounted, floatingRootContext],
	);

	const autoUpdateOptions: AutoUpdateOptions = $derived({
		ancestorScroll: !params.disableAnchorTracking,
		elementResize: !params.disableAnchorTracking && typeof ResizeObserver !== 'undefined',
		layoutShift: !params.disableAnchorTracking && typeof IntersectionObserver !== 'undefined',
	});

	const floating = useFloatingHook(() => {
		const autoUpdateOptionsValue = autoUpdateOptions;
		return {
			rootContext: floatingRootContext as FloatingRootStore,
			open: keepMounted ? mounted : undefined,
			placement,
			middleware,
			strategy: positionMethod,
			whileElementsMounted: keepMounted
				? undefined
				: (...args) => autoUpdate(...args, autoUpdateOptionsValue),
			nodeId: params.nodeId,
			externalTree: params.externalTree,
		};
	});
	const { refs, update } = floating;

	const sides = $derived(floating.middlewareData.adaptiveOrigin || DEFAULT_SIDES);

	// Default to `fixed` when not positioned to prevent `autoFocus` scroll jumps.
	// This ensures the popup is inside the viewport initially before it gets positioned.
	const resolvedPosition: 'absolute' | 'fixed' = $derived(
		floating.isPositioned ? positionMethod : 'fixed',
	);

	const floatingStyles = $derived.by<React.CSSProperties>(() => {
		const isPositioned = floating.isPositioned;
		let base: React.CSSProperties & Record<string, unknown>;
		if (!isPositioned) {
			// Until a position for the current open is computed, ignore any coordinates retained from a
			// previous open (or from a pass that measured the hidden popup as 0x0). Rendering the
			// full-size popup at such stale coordinates can overflow the layout viewport, which makes
			// mobile Chrome zoom the page out and reflow everything the popup is anchored to.
			base = { position: resolvedPosition, top: 0, left: 0 };
		} else if (adaptiveOrigin) {
			base = { position: resolvedPosition, [sides.sideX]: floating.x, [sides.sideY]: floating.y };
		} else {
			base = { ...floating.floatingStyles, position: resolvedPosition };
		}

		// Seed the available size vars so consumer `max-height: min(x, var(--available-height))` rules
		// resolve to a valid length on the first positioning pass, before `size()` writes the real
		// values. Without a fallback the unresolved `var()` invalidates the whole declaration, so the
		// popup is measured unconstrained while `flip()` picks its side, against the full content
		// height rather than the capped one. Seeded unconditionally (not only while `!isPositioned`):
		// the keys must stay present with a constant value so the style diff never rewrites them
		// after mount, preserving the px values `size()` sets imperatively.
		base[AVAILABLE_WIDTH_VAR] = '100vw';
		base[AVAILABLE_HEIGHT_VAR] = '100vh';

		if (!isPositioned) {
			base.opacity = 0;
		}
		return base;
	});

	const registeredPositionReferenceRef: { current: Element | VirtualElement | null } = {
		current: null,
	};

	useIsoLayoutEffect(
		() => {
			if (!mounted) {
				return;
			}

			const anchorValue = anchorValueRef.current;
			const resolvedAnchor = typeof anchorValue === 'function' ? anchorValue() : anchorValue;
			const unwrappedElement =
				(isRef(resolvedAnchor) ? resolvedAnchor.current : resolvedAnchor) || null;
			const finalAnchor = unwrappedElement || null;

			if (finalAnchor !== registeredPositionReferenceRef.current) {
				refs.setPositionReference(finalAnchor);
				registeredPositionReferenceRef.current = finalAnchor;
			}
		},
		() => [mounted, anchorDep],
	);

	$effect(() => {
		// Base UI's dependency list.
		void [mounted, anchorDep];
		untrack(() => {
			if (!mounted) {
				return;
			}

			const anchorValue = anchorValueRef.current;

			// Refs from parent components are set after the layout effect runs and are available in
			// the passive effect. Therefore, if the anchor is a ref, we need to update the position
			// reference here.
			if (typeof anchorValue === 'function') {
				return;
			}

			if (isRef(anchorValue) && anchorValue.current !== registeredPositionReferenceRef.current) {
				refs.setPositionReference(anchorValue.current);
				registeredPositionReferenceRef.current = anchorValue.current;
			}
		});
	});

	$effect(() => {
		const reference = floating.elements.reference;
		const floatingElement = floating.elements.floating;
		const options = autoUpdateOptions;
		if (keepMounted && mounted && reference && floatingElement) {
			return untrack(() => autoUpdate(reference, floatingElement, update, options));
		}
		return undefined;
	});

	const renderedPlacement = $derived(floating.placement);
	const renderedSide = $derived(getSide(renderedPlacement));
	const logicalRenderedSide = $derived(getLogicalSide(sideParam, renderedSide, isRtl));
	const renderedAlign = $derived(getAlignment(renderedPlacement) || 'center');
	const anchorHidden = $derived(Boolean(floating.middlewareData.hide?.referenceHidden));

	// Locks the flipped side, and the alignment too when the consumer opts in, while filtering
	// resizes the popup.
	useIsoLayoutEffect(
		() => {
			if (
				lazyFlip &&
				mounted &&
				floating.isPositioned &&
				(renderedSide !== side || (lockAlign && renderedAlign !== placementAlign))
			) {
				storedMountPlacement = renderedPlacement;
			}
		},
		() => [
			lazyFlip,
			lockAlign,
			mounted,
			floating.isPositioned,
			renderedPlacement,
			renderedSide,
			renderedAlign,
			side,
			placementAlign,
		],
	);

	const arrowStyles = $derived.by(() => {
		const arrowData = floating.middlewareData.arrow;
		return {
			position: 'absolute' as const,
			top: arrowData?.y,
			left: arrowData?.x,
		};
	});

	const arrowUncentered = $derived(floating.middlewareData.arrow?.centerOffset !== 0);

	return {
		get positionerStyles() {
			return floatingStyles;
		},
		get arrowStyles() {
			return arrowStyles;
		},
		arrowRef,
		get arrowUncentered() {
			return arrowUncentered;
		},
		get side() {
			return logicalRenderedSide;
		},
		get align() {
			return renderedAlign;
		},
		get physicalSide() {
			return renderedSide;
		},
		get anchorHidden() {
			return anchorHidden;
		},
		refs,
		get context() {
			return floating.context;
		},
		get isPositioned() {
			return floating.isPositioned;
		},
		update,
	};
}

function isRef(
	param: Element | VirtualElement | React.RefObject<any> | null | undefined,
): param is React.RefObject<any> {
	return param != null && 'current' in param;
}

export interface UseAnchorPositioningSharedParameters {
	/**
	 * An element to position the popup against.
	 * By default, the popup will be positioned against the trigger.
	 */
	anchor?:
		| Element
		| null
		| VirtualElement
		| React.RefObject<Element | null>
		| (() => Element | VirtualElement | null)
		| undefined;
	/**
	 * Determines which CSS `position` property to use.
	 * @default 'absolute'
	 */
	positionMethod?: 'absolute' | 'fixed' | undefined;
	/**
	 * Which side of the anchor element to align the popup against.
	 * May automatically change to avoid collisions.
	 * @default 'bottom'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in pixels.
	 * Also accepts a function that returns the distance to read the dimensions of the anchor
	 * and positioner elements, along with its side and alignment.
	 *
	 * The function takes a `data` object parameter with the following properties:
	 * - `data.anchor`: the dimensions of the anchor element with properties `width` and `height`.
	 * - `data.positioner`: the dimensions of the positioner element with properties `width` and `height`.
	 * - `data.side`: which side of the anchor element the positioner is aligned against.
	 * - `data.align`: how the positioner is aligned relative to the specified side.
	 *
	 * @example
	 * ```jsx
	 * <Positioner
	 *   sideOffset={({ side, align, anchor, positioner }) => {
	 *     return side === 'top' || side === 'bottom'
	 *       ? anchor.height
	 *       : anchor.width;
	 *   }}
	 * />
	 * ```
	 *
	 * @default 0
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'center'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in pixels.
	 * Also accepts a function that returns the offset to read the dimensions of the anchor
	 * and positioner elements, along with its side and alignment.
	 *
	 * The function takes a `data` object parameter with the following properties:
	 * - `data.anchor`: the dimensions of the anchor element with properties `width` and `height`.
	 * - `data.positioner`: the dimensions of the positioner element with properties `width` and `height`.
	 * - `data.side`: which side of the anchor element the positioner is aligned against.
	 * - `data.align`: how the positioner is aligned relative to the specified side.
	 *
	 * @example
	 * ```jsx
	 * <Positioner
	 *   alignOffset={({ side, align, anchor, positioner }) => {
	 *     return side === 'top' || side === 'bottom'
	 *       ? anchor.width
	 *       : anchor.height;
	 *   }}
	 * />
	 * ```
	 *
	 * @default 0
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * An element or a rectangle that delimits the area that the popup is confined to.
	 * @default 'clipping-ancestors'
	 */
	collisionBoundary?: Boundary | undefined;
	/**
	 * Additional space to maintain from the edge of the collision boundary.
	 * @default 5
	 */
	collisionPadding?: Padding | undefined;
	/**
	 * Whether to maintain the popup in the viewport after
	 * the anchor element was scrolled out of view.
	 * @default false
	 */
	sticky?: boolean | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup.
	 *
	 * Use it to prevent the arrow element from hanging out of the rounded corners of a popup.
	 * @default 5
	 */
	arrowPadding?: number | undefined;
	/**
	 * Whether to disable the popup from tracking any layout shift of its positioning anchor.
	 * @default false
	 */
	disableAnchorTracking?: boolean | undefined;
	/**
	 * Determines how to handle collisions when positioning the popup.
	 *
	 * `side` controls overflow on the preferred placement axis (`top`/`bottom` or `left`/`right`):
	 * - `'flip'`: keep the requested side when it fits; otherwise try the opposite side
	 *   (`top` and `bottom`, or `left` and `right`).
	 * - `'shift'`: never change side; keep the requested side and move the popup within
	 *   the clipping boundary so it stays visible.
	 * - `'none'`: do not correct side-axis overflow.
	 *
	 * `align` controls overflow on the alignment axis (`start`/`center`/`end`):
	 * - `'flip'`: keep side, but swap `start` and `end` when the requested alignment overflows.
	 * - `'shift'`: keep side and requested alignment, then nudge the popup along the
	 *   alignment axis to fit.
	 * - `'none'`: do not correct alignment-axis overflow.
	 *
	 * `fallbackAxisSide` controls fallback behavior on the perpendicular axis when the
	 * preferred axis cannot fit:
	 * - `'start'`: allow perpendicular fallback and try the logical start side first
	 *   (`top` before `bottom`, or `left` before `right` in LTR).
	 * - `'end'`: allow perpendicular fallback and try the logical end side first
	 *   (`bottom` before `top`, or `right` before `left` in LTR).
	 * - `'none'`: do not fallback to the perpendicular axis.
	 *
	 * When `side` is `'shift'`, explicitly setting `align` only supports `'shift'` or `'none'`.
	 * If `align` is omitted, it defaults to `'flip'`.
	 *
	 * @example
	 * ```jsx
	 * <Positioner
	 *   collisionAvoidance={{
	 *     side: 'shift',
	 *     align: 'shift',
	 *     fallbackAxisSide: 'none',
	 *   }}
	 * />
	 * ```
	 *
	 */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

export interface UseAnchorPositioningParameters extends UseAnchorPositioningSharedParameters {
	keepMounted?: boolean | undefined;
	floatingRootContext?: FloatingRootContext | undefined;
	mounted: boolean;
	disableAnchorTracking: boolean;
	nodeId?: string | undefined;
	adaptiveOrigin?: Middleware | undefined;
	collisionAvoidance: CollisionAvoidance;
	shift?:
		| {
				crossAxis?: boolean | undefined;
				rootBoundary?: 'layoutViewport' | undefined;
		  }
		| undefined;
	/**
	 * Locks a flipped placement so it doesn't flip back eagerly while filtering resizes the
	 * popup. `true` locks the side only; `'placement'` also locks the alignment.
	 */
	lazyFlip?: boolean | 'placement' | undefined;
	externalTree?: FloatingTreeStore | undefined;
	/**
	 * Optional middleware that can replace the measured reference rect before offsets and collision
	 * middleware run. Used by Preview Card to position against a specific inline line box.
	 */
	inline?: Middleware | undefined;
}

export interface UseAnchorPositioningReturnValue {
	positionerStyles: React.CSSProperties;
	arrowStyles: React.CSSProperties;
	arrowRef: React.RefObject<Element | null>;
	arrowUncentered: boolean;
	side: Side;
	align: Align;
	physicalSide: PhysicalSide;
	anchorHidden: boolean;
	refs: UseFloatingReturn['refs'];
	context: FloatingContext;
	isPositioned: boolean;
	update: () => void;
}
