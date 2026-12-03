<!--
	Svelte port of packages/react/src/utils/ItemIndicator.tsx @ v1.9.0
	The public wrappers mount this component only when selected or kept mounted, avoiding the
	effect costs for unselected items.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useTransitionStatus } from '../internals/useTransitionStatus.svelte.js';
	import type { TransitionStatus } from '../internals/useTransitionStatus.svelte.js';
	import { useOpenChangeComplete } from '../internals/useOpenChangeComplete.svelte.js';
	import { transitionStatusMapping } from '../internals/stateAttributesMapping.js';
	import type { BaseUIComponentProps } from '../../../internal/render.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import RenderElement from '../../../internal/render-element.svelte';

	interface ItemIndicatorState {
		selected: boolean;
		transitionStatus: TransitionStatus;
	}

	interface ItemIndicatorProps
		extends
			Omit<HTMLAttributes<HTMLSpanElement>, 'class' | 'style' | 'children'>,
			BaseUIComponentProps<ItemIndicatorState, HTMLSpanElement> {
		children?: Snippet | undefined;
		keepMounted?: boolean | undefined;
		selected: boolean;
	}

	let {
		render,
		class: className,
		style,
		keepMounted: _keepMounted,
		selected,
		ref = $bindable(null),
		children,
		...elementProps
	}: ItemIndicatorProps = $props();

	const indicatorRef: { current: HTMLSpanElement | null } = { current: null };

	const transition = useTransitionStatus(() => selected);

	const indicatorState: ItemIndicatorState = $derived({
		selected,
		transitionStatus: transition.transitionStatus,
	});

	useOpenChangeComplete(() => ({
		batch: true,
		enabled: !selected,
		open: selected,
		ref: indicatorRef,
		onComplete() {
			if (!selected) {
				transition.setMounted(false);
			}
		},
	}));
</script>

{#snippet content()}
	{#if children}
		{@render children()}
	{:else}
		✔️
	{/if}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={indicatorState}
	bind:ref
	refs={[indicatorRef]}
	stateAttributesMapping={transitionStatusMapping}
	props={mergeProps({ 'aria-hidden': true }, elementProps)}
	children={content}
/>
