<!-- Svelte port of packages/react/src/filter-dropdown/empty/FilterDropdownEmpty.tsx @ v1.9.0 -->
<script lang="ts">
	import { useInitialLiveRegionTextMutation } from '../internals/useInitialLiveRegionTextMutation.svelte.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import RenderElement from '../../../internal/render-element.svelte';
	import { useFilterDropdownItemContext } from './FilterDropdownRootContext.svelte.js';
	import { selectors } from './store.js';
	import type { FilterDropdownEmptyProps, FilterDropdownEmptyState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: FilterDropdownEmptyProps = $props();

	const { store } = useFilterDropdownItemContext();

	const isEmpty = $derived(store.use(selectors.isEmpty));

	// Items mounting alongside register in effects, after this first render, and don't register on
	// the server at all. Deciding once they have keeps the children from mounting for a frame on
	// every open, and the message out of server markup.
	let ready = $state(false);
	$effect(() => {
		ready = true;
	});

	const visible = $derived(ready && isEmpty);

	const emptyRef = useInitialLiveRegionTextMutation<HTMLDivElement>(() => visible);

	const emptyState: FilterDropdownEmptyState = {};
</script>

<RenderElement
	tag="div"
	enabled={visible}
	{render}
	class={className}
	{style}
	state={emptyState}
	bind:ref
	refs={[emptyRef]}
	props={mergeProps({ role: 'status', 'aria-live': 'polite', 'aria-atomic': true }, elementProps)}
	{children}
/>
