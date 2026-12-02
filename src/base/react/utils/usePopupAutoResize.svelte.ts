// Ported from mui/base-ui packages/react/src/utils/usePopupAutoResize.ts @ v1.9.0
// Svelte: parameters come through a getter. The callbacks are read when the effect runs, like
// `useStableCallback`. Call during component init.
import { useAnimationFrame } from '../../utils/useAnimationFrame.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { NOOP, EMPTY_OBJECT } from '../../utils/empty.js';
import { useAnimationsFinished } from '../internals/useAnimationsFinished.js';
import { getCssDimensions } from './getCssDimensions.js';
import type { Dimensions } from '../floating-ui-react/types.js';
import type { Side } from '../internals/useAnchorPositioning.svelte.js';
import * as CommonPopupCssVars from './CommonPopupCssVars.js';
import * as CommonPositionerCssVars from './CommonPositionerCssVars.js';

/**
 * Allows the element to automatically resize based on its content while supporting animations.
 */
export function usePopupAutoResize(getParameters: () => UsePopupAutoResizeParameters) {
	const parameters = $derived(getParameters());
	const popupElement = $derived(parameters.popupElement);
	const positionerElement = $derived(parameters.positionerElement);
	const mounted = $derived(parameters.mounted);
	const content = $derived(parameters.content);

	const runOnceAnimationsFinish = useAnimationsFinished(() => popupElement, true);

	const animationFrame = useAnimationFrame();

	let committedDimensions: Dimensions | null = null;

	const anchoringStyles = $derived(getPopupAnchoringStyles(parameters.side, parameters.direction));

	useIsoLayoutEffect(
		() => {
			// Reset the state when the popup is closed.
			if (!mounted) {
				committedDimensions = null;
				return undefined;
			}

			if (!popupElement || !positionerElement) {
				return undefined;
			}

			const popup = popupElement;
			const onMeasureLayout = parameters.onMeasureLayout;
			const onMeasureLayoutComplete = parameters.onMeasureLayoutComplete;

			const restoreAnchoringStyles = applyElementStyles(popup, anchoringStyles);

			// Measure the rendered size to enable transitions:
			setPopupCssSize(popup, 'auto');

			const restorePopupPosition = overrideElementStyle(popup, 'position', 'static');
			const restorePopupTransform = overrideElementStyle(popup, 'transform', 'none');
			const restorePopupScale = overrideElementStyle(popup, 'scale', '1');
			const restorePositionerAvailableSize = applyElementStyles(positionerElement, {
				[CommonPositionerCssVars.availableWidth]: 'max-content',
				[CommonPositionerCssVars.availableHeight]: 'max-content',
			});

			function restoreMeasurementOverrides() {
				restorePopupPosition();
				restorePopupTransform();
				restorePositionerAvailableSize();
				restorePopupScale();
			}

			onMeasureLayout?.();

			// Initial render (for each time the popup opens).
			if (committedDimensions === null) {
				setPositionerCssSize(positionerElement, 'max-content');

				const dimensions = getCssDimensions(popup);

				committedDimensions = dimensions;

				setPositionerCssSize(positionerElement, dimensions);
				restoreMeasurementOverrides();
				onMeasureLayoutComplete?.(null, dimensions);

				return restoreAnchoringStyles;
			}

			// Subsequent renders while open (when `content` changes).
			setPositionerCssSize(positionerElement, 'max-content');

			const previousDimensions = committedDimensions;
			const newDimensions = getCssDimensions(popup);

			// Commit immediately so future content changes have a stable previous size.
			committedDimensions = newDimensions;

			setPopupCssSize(popup, previousDimensions);
			restoreMeasurementOverrides();
			onMeasureLayoutComplete?.(previousDimensions, newDimensions);

			setPositionerCssSize(positionerElement, newDimensions);

			const abortController = new AbortController();

			animationFrame.request(() => {
				setPopupCssSize(popup, newDimensions);

				runOnceAnimationsFinish(() => {
					popup.style.setProperty(CommonPopupCssVars.popupWidth, 'auto');
					popup.style.setProperty(CommonPopupCssVars.popupHeight, 'auto');
				}, abortController.signal);
			});

			return () => {
				abortController.abort();
				animationFrame.cancel();
				restoreAnchoringStyles();
			};
		},
		() => [content, popupElement, positionerElement, mounted, anchoringStyles],
	);
}

export interface UsePopupAutoResizeParameters {
	/**
	 * Element to resize.
	 */
	popupElement: HTMLElement | null;
	/*
	 * Positioner element (parent of the popup)
	 */
	positionerElement: HTMLElement | null;
	/**
	 * Whether the popup is mounted.
	 */
	mounted: boolean;
	/*
	 * Content that may change and trigger a resize.
	 * This doesn't have to be the actual content of the popup, but a value that triggers a resize.
	 */
	content: unknown;
	/**
	 * Callback fired immediately before measuring the dimensions of the new content.
	 */
	onMeasureLayout?: (() => void) | undefined;
	/**
	 * Callback fired after the new dimensions have been measured.
	 *
	 * @param previousDimensions Dimensions before the change, or `null` if this is the first measurement.
	 * @param newDimensions Newly measured dimensions.
	 */
	onMeasureLayoutComplete?:
		| ((previousDimensions: Dimensions | null, newDimensions: Dimensions) => void)
		| undefined;

	side: Side;
	direction: 'ltr' | 'rtl';
}

function getPopupAnchoringStyles(side: Side, direction: 'ltr' | 'rtl'): Record<string, string> {
	// Ensure popup size transitions correctly when anchored to `bottom` (side=top) or `right` (side=left).
	const isPhysicalTop = side === 'top';
	const isPhysicalLeft =
		side === 'left' || side === (direction === 'rtl' ? 'inline-end' : 'inline-start');

	if (!isPhysicalTop && !isPhysicalLeft) {
		return EMPTY_OBJECT as Record<string, string>;
	}

	return {
		position: 'absolute',
		[isPhysicalTop ? 'bottom' : 'top']: '0',
		[isPhysicalLeft ? 'right' : 'left']: '0',
	};
}

function overrideElementStyle(element: HTMLElement, property: string, value: string) {
	const originalValue = element.style.getPropertyValue(property);
	element.style.setProperty(property, value);

	return () => {
		element.style.setProperty(property, originalValue);
	};
}

function applyElementStyles(element: HTMLElement, styles: Record<string, string>) {
	const restorers: Array<() => void> = [];

	for (const [key, value] of Object.entries(styles)) {
		restorers.push(overrideElementStyle(element, key, value));
	}

	return restorers.length
		? () => {
				restorers.forEach((restore) => restore());
			}
		: NOOP;
}

function setPopupCssSize(popupElement: HTMLElement, size: Dimensions | 'auto') {
	const width = size === 'auto' ? 'auto' : `${size.width}px`;
	const height = size === 'auto' ? 'auto' : `${size.height}px`;
	popupElement.style.setProperty(CommonPopupCssVars.popupWidth, width);
	popupElement.style.setProperty(CommonPopupCssVars.popupHeight, height);
}

function setPositionerCssSize(positionerElement: HTMLElement, size: Dimensions | 'max-content') {
	const width = size === 'max-content' ? 'max-content' : `${size.width}px`;
	const height = size === 'max-content' ? 'max-content' : `${size.height}px`;
	positionerElement.style.setProperty(CommonPositionerCssVars.positionerWidth, width);
	positionerElement.style.setProperty(CommonPositionerCssVars.positionerHeight, height);
}
