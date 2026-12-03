<!-- Ported from mui/base-ui packages/react/src/select/scroll-arrow/SelectScrollArrow.tsx @ v1.9.0 -->
<script lang="ts" module>
	import {
		getMaxScrollOffset,
		normalizeScrollOffset,
		SCROLL_EDGE_TOLERANCE_PX,
	} from '../base/react/utils/scrollEdges.js';

	function getTargetScrollTop(
		items: Array<HTMLElement | null>,
		isUp: boolean,
		scrollTop: number,
		clientHeight: number,
		scrollArrowHeight: number,
		maxScrollTop: number,
	) {
		if (isUp) {
			let firstVisibleIndex = 0;
			const visibleTop = scrollTop + scrollArrowHeight - SCROLL_EDGE_TOLERANCE_PX;

			for (let i = 0; i < items.length; i += 1) {
				const item = items[i];
				if (item && item.offsetTop >= visibleTop) {
					firstVisibleIndex = i;
					break;
				}
			}

			const targetIndex = Math.max(0, firstVisibleIndex - 1);
			const targetItem = items[targetIndex];
			return targetIndex < firstVisibleIndex && targetItem
				? normalizeScrollOffset(targetItem.offsetTop - scrollArrowHeight, maxScrollTop)
				: 0;
		}

		let lastVisibleIndex = items.length - 1;
		const visibleBottom = scrollTop + clientHeight - scrollArrowHeight + SCROLL_EDGE_TOLERANCE_PX;

		for (let i = 0; i < items.length; i += 1) {
			const item = items[i];
			if (item && item.offsetTop + item.offsetHeight > visibleBottom) {
				lastVisibleIndex = Math.max(0, i - 1);
				break;
			}
		}

		const targetIndex = Math.min(items.length - 1, lastVisibleIndex + 1);
		const targetItem = items[targetIndex];
		return targetIndex > lastVisibleIndex && targetItem
			? normalizeScrollOffset(
					targetItem.offsetTop + targetItem.offsetHeight - clientHeight + scrollArrowHeight,
					maxScrollTop,
				)
			: maxScrollTop;
	}
</script>

<script lang="ts">
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { useSelectPositionerContext } from '../base/react/select/positioner/SelectPositionerContext.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectScrollArrowProps, SelectScrollArrowState } from './types.js';

	/**
	 * @internal
	 */
	let {
		render,
		class: className,
		style,
		direction,
		keepMounted,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectScrollArrowProps = $props();

	const isUp = $derived(direction === 'up');

	const store = useSelectRootContext();
	const positioner = useSelectPositionerContext();

	const stateVisible = $derived(
		store.useState(isUp ? 'scrollUpArrowVisible' : 'scrollDownArrowVisible'),
	);
	const openMethod = $derived(store.useState('openMethod'));

	// Scroll arrows are disabled for touch modality as they are a hover-only element.
	const visible = $derived(stateVisible && openMethod !== 'touch');

	const timeout = useTimeout();

	const scrollArrowRef = $derived(
		isUp ? positioner.scrollUpArrowRef : positioner.scrollDownArrowRef,
	);

	const transition = useTransitionStatus(() => visible);

	useIsoLayoutEffect(
		() => {
			store.context.scrollArrowsMountedCountRef.current += 1;
			store.set('hasScrollArrows', true);

			return () => {
				store.context.scrollArrowsMountedCountRef.current = Math.max(
					0,
					store.context.scrollArrowsMountedCountRef.current - 1,
				);
				if (store.context.scrollArrowsMountedCountRef.current === 0) {
					store.set('hasScrollArrows', false);
				}
			};
		},
		() => [store],
	);

	useOpenChangeComplete(() => ({
		open: visible,
		ref: scrollArrowRef,
		onComplete() {
			if (!visible) {
				transition.setMounted(false);
			}
		},
	}));

	const arrowState: SelectScrollArrowState = $derived({
		direction,
		visible,
		side: positioner.side,
		transitionStatus: transition.transitionStatus,
	});

	const defaultProps = {
		'aria-hidden': true,
		style: {
			position: 'absolute',
		},
		onmousemove(event: MouseEvent) {
			if ((event.movementX === 0 && event.movementY === 0) || timeout.isStarted()) {
				return;
			}

			store.set('activeIndex', null);

			function scrollNextItem() {
				const scroller = store.state.listElement ?? store.context.popupRef.current;
				if (!scroller) {
					return;
				}

				store.set('activeIndex', null);
				store.context.handleScrollArrowVisibility(scroller);

				const maxScrollTop = getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
				const scrollTop = normalizeScrollOffset(scroller.scrollTop, maxScrollTop);
				const isScrolledToEdge = scrollTop === (isUp ? 0 : maxScrollTop);
				const items = store.context.listRef.current;

				if (scrollTop !== scroller.scrollTop) {
					scroller.scrollTop = scrollTop;
				}

				if (isScrolledToEdge) {
					timeout.clear();
					return;
				}

				if (items.length > 0) {
					const scrollArrowHeight = scrollArrowRef.current?.offsetHeight || 0;
					scroller.scrollTop = getTargetScrollTop(
						items,
						isUp,
						scrollTop,
						scroller.clientHeight,
						scrollArrowHeight,
						maxScrollTop,
					);
				}

				timeout.start(40, scrollNextItem);
			}

			timeout.start(40, scrollNextItem);
		},
		onmouseleave() {
			timeout.clear();
		},
	};

	const shouldRender = $derived(transition.mounted || keepMounted);
</script>

{#snippet content()}
	{#if children}
		{@render children()}
	{:else}
		{isUp ? '▲' : '▼'}
	{/if}
{/snippet}

{#if shouldRender}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={arrowState}
		bind:ref
		refs={[scrollArrowRef as { current: HTMLElement | null }]}
		stateAttributesMapping={transitionStatusMapping}
		props={mergeProps(defaultProps, elementProps)}
		children={content}
	/>
{/if}
