<!-- Ported from mui/base-ui packages/react/src/scroll-area/root/ScrollAreaRoot.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type {
		Coords,
		HiddenState,
		OverflowEdges,
		SetStateAction,
		Size,
	} from '../base/react/scroll-area/root/ScrollAreaRootContext.svelte.js';
	import type { ScrollAreaRootProps } from './types.js';

	const DEFAULT_COORDS: Coords = { x: 0, y: 0 };
	const DEFAULT_SIZE: Size = { width: 0, height: 0 };
	const DEFAULT_OVERFLOW_EDGES: OverflowEdges = {
		xStart: false,
		xEnd: false,
		yStart: false,
		yEnd: false,
	};
	const DEFAULT_HIDDEN_STATE: HiddenState = { x: true, y: true, corner: true };

	function resolve<T>(action: SetStateAction<T>, prev: T): T {
		return typeof action === 'function' ? (action as (prev: T) => T)(prev) : action;
	}

	function normalizeOverflowEdgeThreshold(
		threshold: ScrollAreaRootProps['overflowEdgeThreshold'] | undefined,
	) {
		const thresholds =
			typeof threshold === 'number'
				? { xStart: threshold, xEnd: threshold, yStart: threshold, yEnd: threshold }
				: threshold;

		return {
			xStart: Math.max(0, thresholds?.xStart || 0),
			xEnd: Math.max(0, thresholds?.xEnd || 0),
			yStart: Math.max(0, thresholds?.yStart || 0),
			yEnd: Math.max(0, thresholds?.yEnd || 0),
		};
	}
</script>

<script lang="ts">
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useNonce } from '../csp-provider/use-nonce.js';
	import { setScrollAreaRootContext } from '../base/react/scroll-area/root/ScrollAreaRootContext.svelte.js';
	import { SCROLL_TIMEOUT } from '../base/react/scroll-area/constants.js';
	import { getOffset } from '../base/react/scroll-area/utils/getOffset.js';
	import { scrollAreaStateAttributesMapping } from '../base/react/scroll-area/root/stateAttributes.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { contains } from '../base/react/floating-ui-react/utils/element.js';
	import * as ScrollAreaRootCssVars from '../base/react/scroll-area/root/ScrollAreaRootCssVars.js';
	import * as ScrollAreaScrollbarDataAttributes from '../base/react/scroll-area/scrollbar/ScrollAreaScrollbarDataAttributes.js';
	import DisableScrollbarStyle from '../base/react/utils/DisableScrollbarStyle.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ScrollAreaRootState } from './types.js';

	let {
		render,
		class: className,
		overflowEdgeThreshold: overflowEdgeThresholdProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ScrollAreaRootProps = $props();

	const threshold = $derived(normalizeOverflowEdgeThreshold(overflowEdgeThresholdProp));

	const uid = $props.id();
	const rootId = useBaseUiId(undefined, uid);

	const scrollYTimeout = useTimeout();
	const scrollXTimeout = useTimeout();

	// PENDING(csp-provider): Base UI's CSPProvider also has `disableStyleElements`, which skips the
	// style element. The snapshot CspProvider only carries `nonce`.
	const nonce = useNonce();

	let hovering = $state(false);
	let scrollingX = $state(false);
	let scrollingY = $state(false);
	let touchModality = $state(false);
	let hasMeasuredScrollbar = $state(false);
	let cornerSize = $state.raw<Size>(DEFAULT_SIZE);
	let thumbSize = $state.raw<Size>(DEFAULT_SIZE);
	let overflowEdges = $state.raw<OverflowEdges>(DEFAULT_OVERFLOW_EDGES);
	let hiddenState = $state.raw<HiddenState>(DEFAULT_HIDDEN_STATE);

	const rootRef: { current: HTMLDivElement | null } = { current: null };
	const viewportRef: { current: HTMLDivElement | null } = { current: null };
	const scrollbarYRef: { current: HTMLDivElement | null } = { current: null };
	const scrollbarXRef: { current: HTMLDivElement | null } = { current: null };
	const thumbYRef: { current: HTMLDivElement | null } = { current: null };
	const thumbXRef: { current: HTMLDivElement | null } = { current: null };
	const cornerRef: { current: HTMLDivElement | null } = { current: null };

	let activePointerId: number | null = null;
	let startY = 0;
	let startX = 0;
	let startScrollTop = 0;
	let startScrollLeft = 0;
	let currentOrientation: 'vertical' | 'horizontal' = 'vertical';
	let scrollPosition = DEFAULT_COORDS;
	let savedSnapType: string | null = null;

	function setScrolling(vertical: boolean, value: boolean) {
		if (vertical) {
			scrollingY = value;
		} else {
			scrollingX = value;
		}
	}

	function startScrolling(vertical: boolean) {
		const timeout = vertical ? scrollYTimeout : scrollXTimeout;

		setScrolling(vertical, true);
		timeout.start(SCROLL_TIMEOUT, () => {
			setScrolling(vertical, false);
		});
	}

	function handleScroll(nextScrollPosition: Coords) {
		const offsetX = nextScrollPosition.x - scrollPosition.x;
		const offsetY = nextScrollPosition.y - scrollPosition.y;

		scrollPosition = nextScrollPosition;

		if (offsetY !== 0) {
			startScrolling(true);
		}

		if (offsetX !== 0) {
			startScrolling(false);
		}
	}

	// CSS scroll snap forces every programmatic scroll to land on a snap
	// point, making thumb dragging jump between snap points. Native
	// scrollbars suppress snapping while dragging, so disable it until the
	// pointer is released; restoring the value re-snaps the viewport. The
	// save is guarded so a second pointer during an active drag can't
	// clobber the saved value with `none`.
	function disableViewportSnap() {
		const viewportEl = viewportRef.current;
		if (viewportEl && savedSnapType === null) {
			savedSnapType = viewportEl.style.scrollSnapType;
			viewportEl.style.scrollSnapType = 'none';
		}
	}

	function handlePointerDown(event: PointerEvent) {
		if (event.button !== 0) {
			return;
		}

		if (activePointerId !== null) {
			const activeThumb = currentOrientation === 'vertical' ? thumbYRef.current : thumbXRef.current;
			// A live drag holds capture for the active pointer — ignore other pointers.
			// No capture means the release went missing entirely (silent capture drop
			// with an id that never reappears, e.g. a lost touch contact), so let the
			// new pointer take over the latch instead of leaving dragging dead.
			if (activeThumb?.hasPointerCapture(activePointerId)) {
				return;
			}
		}

		activePointerId = event.pointerId;
		startY = event.clientY;
		startX = event.clientX;
		currentOrientation = (event.currentTarget as Element).getAttribute(
			ScrollAreaScrollbarDataAttributes.orientation,
		) as 'vertical' | 'horizontal';

		const viewportEl = viewportRef.current;
		if (viewportEl) {
			startScrollTop = viewportEl.scrollTop;
			startScrollLeft = viewportEl.scrollLeft;
			disableViewportSnap();
		}

		const thumb = currentOrientation === 'vertical' ? thumbYRef.current : thumbXRef.current;
		thumb?.setPointerCapture(event.pointerId);
	}

	function handlePointerUp(event: PointerEvent) {
		if (event.pointerId !== activePointerId) {
			return;
		}

		activePointerId = null;
		// Clear the drag's scrolling state immediately rather than waiting for the
		// `SCROLL_TIMEOUT` timer armed by the last drag move, so every release path
		// (real, `pointercancel`, or the missed-release fallback) behaves the same.
		setScrolling(currentOrientation === 'vertical', false);

		if (savedSnapType !== null) {
			if (viewportRef.current) {
				viewportRef.current.style.scrollSnapType = savedSnapType;
			}
			savedSnapType = null;
		}

		const thumb = currentOrientation === 'vertical' ? thumbYRef.current : thumbXRef.current;
		// `pointercancel` releases capture implicitly, so guard against releasing a
		// capture we no longer hold (which would throw).
		if (thumb?.hasPointerCapture(event.pointerId)) {
			thumb.releasePointerCapture(event.pointerId);
		}
	}

	function handlePointerMove(event: PointerEvent) {
		if (event.pointerId !== activePointerId) {
			return;
		}

		// The release can go missing entirely (e.g. the browser drops pointer
		// capture while the scrollbar is hidden mid-drag), leaving the drag
		// latched so a buttonless hover over the thumb scrolls the viewport.
		// Treat a move without the primary button held (`buttons` bit 1 unset)
		// as the missed release.
		if (event.buttons % 2 === 0) {
			handlePointerUp(event);
			return;
		}

		const viewportEl = viewportRef.current;
		if (!viewportEl) {
			return;
		}

		const vertical = currentOrientation === 'vertical';
		const thumbEl = vertical ? thumbYRef.current : thumbXRef.current;
		const scrollbarEl = vertical ? scrollbarYRef.current : scrollbarXRef.current;
		if (!thumbEl || !scrollbarEl) {
			return;
		}

		const axis = vertical ? 'y' : 'x';
		const scrollbarOffset = getOffset(scrollbarEl, 'padding', axis);
		const thumbOffset = getOffset(thumbEl, 'margin', axis);
		const thumbSizePx = vertical ? thumbEl.offsetHeight : thumbEl.offsetWidth;
		const trackSize = vertical ? scrollbarEl.offsetHeight : scrollbarEl.offsetWidth;
		const maxThumbOffset = trackSize - thumbSizePx - scrollbarOffset - thumbOffset;
		// A short or heavily padded track can drive `maxThumbOffset` to zero or
		// negative once the thumb hits its `MIN_THUMB_SIZE` floor. Dividing by it
		// would yield a non-finite (`Infinity`/`NaN`) or inverted scroll position.
		const delta = vertical ? event.clientY - startY : event.clientX - startX;
		const scrollRatio = maxThumbOffset <= 0 ? 0 : delta / maxThumbOffset;

		const scrollableSize = vertical ? viewportEl.scrollHeight : viewportEl.scrollWidth;
		const viewportSize = vertical ? viewportEl.clientHeight : viewportEl.clientWidth;
		const startScroll = vertical ? startScrollTop : startScrollLeft;
		const nextScroll = startScroll + scrollRatio * (scrollableSize - viewportSize);

		if (vertical) {
			viewportEl.scrollTop = nextScroll;
		} else {
			viewportEl.scrollLeft = nextScroll;
		}
		event.preventDefault();

		startScrolling(vertical);
	}

	function handleTouchModalityChange(event: PointerEvent) {
		touchModality = event.pointerType === 'touch';
	}

	function handlePointerEnterOrMove(event: PointerEvent) {
		handleTouchModalityChange(event);

		if (event.pointerType !== 'touch') {
			const isTargetRootChild = contains(rootRef.current, event.target as Element);
			hovering = isTargetRootChild;
		}
	}

	const rootState: ScrollAreaRootState = $derived({
		scrolling: scrollingX || scrollingY,
		hasOverflowX: !hiddenState.x,
		hasOverflowY: !hiddenState.y,
		overflowXStart: overflowEdges.xStart,
		overflowXEnd: overflowEdges.xEnd,
		overflowYStart: overflowEdges.yStart,
		overflowYEnd: overflowEdges.yEnd,
		cornerHidden: hiddenState.corner,
	});

	const ownProps = $derived({
		role: 'presentation',
		onpointerenter: handlePointerEnterOrMove,
		onpointermove: handlePointerEnterOrMove,
		onpointerdown: handleTouchModalityChange,
		onpointerleave() {
			hovering = false;
		},
		style: {
			position: 'relative',
			[ScrollAreaRootCssVars.scrollAreaCornerHeight]: `${cornerSize.height}px`,
			[ScrollAreaRootCssVars.scrollAreaCornerWidth]: `${cornerSize.width}px`,
		},
	});

	setScrollAreaRootContext({
		handlePointerDown,
		handlePointerMove,
		handlePointerUp,
		handleScroll,
		disableViewportSnap,
		get cornerSize() {
			return cornerSize;
		},
		setCornerSize(action) {
			cornerSize = resolve(action, cornerSize);
		},
		get thumbSize() {
			return thumbSize;
		},
		setThumbSize(action) {
			thumbSize = resolve(action, thumbSize);
		},
		get hasMeasuredScrollbar() {
			return hasMeasuredScrollbar;
		},
		setHasMeasuredScrollbar(action) {
			hasMeasuredScrollbar = resolve(action, hasMeasuredScrollbar);
		},
		get touchModality() {
			return touchModality;
		},
		cornerRef,
		get scrollingX() {
			return scrollingX;
		},
		get scrollingY() {
			return scrollingY;
		},
		get hovering() {
			return hovering;
		},
		setHovering(action) {
			hovering = resolve(action, hovering);
		},
		viewportRef,
		scrollbarYRef,
		scrollbarXRef,
		thumbYRef,
		thumbXRef,
		rootId,
		get hiddenState() {
			return hiddenState;
		},
		setHiddenState(action) {
			hiddenState = resolve(action, hiddenState);
		},
		get overflowEdges() {
			return overflowEdges;
		},
		setOverflowEdges(action) {
			overflowEdges = resolve(action, overflowEdges);
		},
		get viewportState() {
			return rootState;
		},
		get overflowEdgeThreshold() {
			return threshold;
		},
	});
</script>

<DisableScrollbarStyle {nonce} />
<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	refs={[rootRef]}
	stateAttributesMapping={scrollAreaStateAttributesMapping}
	props={mergeProps(ownProps, elementProps)}
	{children}
/>
