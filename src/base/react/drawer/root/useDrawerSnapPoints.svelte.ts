// Ported from mui/base-ui packages/react/src/drawer/root/useDrawerSnapPoints.ts @ v1.9.0
// Svelte: call during component init. The result's fields are getters.
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { ownerDocument } from '../../../utils/owner.js';
import { clamp } from '../../../utils/clamp.js';
import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
import { useDrawerRootContext } from './DrawerRootContext.svelte.js';
import type { DrawerSnapPoint } from './DrawerRootContext.svelte.js';

export interface ResolvedDrawerSnapPoint {
	value: DrawerSnapPoint;
	height: number;
	offset: number;
}

/**
 * Resolves the vertical swipe movement for a snap point, applying square-root damping once the drag
 * overshoots the fully-open edge (`nextOffset < 0`) so the popup resists travelling past it.
 */
export function getSnapPointSwipeMovement(baseOffset: number, movementValue: number): number {
	const nextOffset = baseOffset + movementValue;
	if (nextOffset >= 0) {
		return movementValue;
	}

	return -Math.sqrt(-nextOffset) - baseOffset;
}

function resolveSnapPointValue(
	snapPoint: DrawerSnapPoint,
	viewportHeight: number,
	rootFontSize: number,
) {
	if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) {
		return null;
	}

	if (typeof snapPoint === 'number') {
		if (!Number.isFinite(snapPoint)) {
			return null;
		}

		if (snapPoint <= 1) {
			return clamp(snapPoint, 0, 1) * viewportHeight;
		}

		return snapPoint;
	}

	const trimmed = snapPoint.trim();

	if (trimmed.endsWith('px')) {
		const value = Number.parseFloat(trimmed);
		return Number.isFinite(value) ? value : null;
	}

	if (trimmed.endsWith('rem')) {
		const value = Number.parseFloat(trimmed);
		return Number.isFinite(value) ? value * rootFontSize : null;
	}

	return null;
}

/**
 * Returns the index of the value closest to `target`, or `-1` if `values` is empty.
 */
export function closestSnapPointIndex(values: number[], target: number): number {
	let closestIndex = -1;
	let closestDistance = Infinity;

	for (let index = 0; index < values.length; index += 1) {
		const distance = Math.abs(values[index] - target);
		if (distance < closestDistance) {
			closestDistance = distance;
			closestIndex = index;
		}
	}

	return closestIndex;
}

export function useDrawerSnapPoints() {
	const store = useDialogRootContext();
	const drawerRootContext = useDrawerRootContext();
	const viewportElement = $derived(store.useState('viewportElement'));

	let viewportHeight = $state.raw(0);
	let rootFontSize = $state.raw(16);

	// Svelte: the effect passes the element it observes, so a resize callback queued before this
	// component was destroyed doesn't read its derived state.
	function measureViewportHeight(viewportElement: HTMLElement | null) {
		const doc = ownerDocument(viewportElement);
		const html = doc.documentElement;

		viewportHeight = viewportElement ? viewportElement.offsetHeight : html.clientHeight;

		const fontSize = parseFloat(getComputedStyle(html).fontSize);
		if (Number.isFinite(fontSize)) {
			rootFontSize = fontSize;
		}
	}

	useIsoLayoutEffect(
		() => {
			const element = viewportElement;
			measureViewportHeight(element);

			if (!element || typeof ResizeObserver !== 'function') {
				return undefined;
			}

			const resizeObserver = new ResizeObserver(() => measureViewportHeight(element));
			resizeObserver.observe(element);
			return () => {
				resizeObserver.disconnect();
			};
		},
		() => [viewportElement],
	);

	const resolvedSnapPoints = $derived.by<ResolvedDrawerSnapPoint[]>(() => {
		const snapPoints = drawerRootContext.snapPoints;
		const popupHeight = drawerRootContext.popupHeight;
		if (!snapPoints || snapPoints.length === 0 || viewportHeight <= 0 || popupHeight <= 0) {
			return [];
		}

		const maxHeight = Math.min(popupHeight, viewportHeight);

		const resolved = snapPoints
			.map((value): ResolvedDrawerSnapPoint | null => {
				const resolvedHeight = resolveSnapPointValue(value, viewportHeight, rootFontSize);
				if (resolvedHeight === null) {
					return null;
				}

				const clampedHeight = clamp(resolvedHeight, 0, maxHeight);
				return {
					value,
					height: clampedHeight,
					offset: Math.max(0, popupHeight - clampedHeight),
				};
			})
			.filter((point): point is ResolvedDrawerSnapPoint => Boolean(point));

		if (resolved.length <= 1) {
			return resolved;
		}

		const deduped: ResolvedDrawerSnapPoint[] = [];
		const seenHeights: number[] = [];

		for (let index = resolved.length - 1; index >= 0; index -= 1) {
			const point = resolved[index];
			const isDuplicate = seenHeights.some((height) => Math.abs(height - point.height) <= 1);
			if (isDuplicate) {
				continue;
			}

			seenHeights.push(point.height);
			deduped.push(point);
		}

		deduped.reverse();
		return deduped;
	});

	const resolvedActiveSnapPoint = $derived.by(() => {
		const activeSnapPoint = drawerRootContext.activeSnapPoint;
		const popupHeight = drawerRootContext.popupHeight;
		if (activeSnapPoint === null) {
			return undefined;
		}

		const exactMatch = resolvedSnapPoints.find((point) => Object.is(point.value, activeSnapPoint));
		if (exactMatch) {
			return exactMatch;
		}

		const maxHeight = Math.min(popupHeight, viewportHeight);
		const resolvedHeight = resolveSnapPointValue(activeSnapPoint, viewportHeight, rootFontSize);
		if (resolvedHeight === null) {
			return undefined;
		}

		const clampedHeight = clamp(resolvedHeight, 0, maxHeight);
		return resolvedSnapPoints[
			closestSnapPointIndex(
				resolvedSnapPoints.map((point) => point.height),
				clampedHeight,
			)
		];
	});

	return {
		get snapPoints() {
			return drawerRootContext.snapPoints;
		},
		get activeSnapPoint() {
			return drawerRootContext.activeSnapPoint;
		},
		setActiveSnapPoint: drawerRootContext.setActiveSnapPoint,
		get popupHeight() {
			return drawerRootContext.popupHeight;
		},
		get viewportHeight() {
			return viewportHeight;
		},
		get resolvedSnapPoints() {
			return resolvedSnapPoints;
		},
		get activeSnapPointOffset() {
			return resolvedActiveSnapPoint?.offset ?? null;
		},
	};
}
