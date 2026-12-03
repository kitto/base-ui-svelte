<!-- Ported from mui/base-ui packages/react/src/combobox/empty/ComboboxEmpty.tsx @ v1.9.0 -->
<script lang="ts">
	import {
		useComboboxDerivedItemsContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useInitialLiveRegionTextMutation } from '../base/react/internals/useInitialLiveRegionTextMutation.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxEmptyProps, ComboboxEmptyState } from './types.js';

	/**
	 * Renders its children only when the list is empty.
	 * Requires the `items` prop on the root component.
	 * Announces changes politely to screen readers.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children: childrenProp,
		...elementProps
	}: ComboboxEmptyProps = $props();

	const derivedItems = useComboboxDerivedItemsContext();
	const store = useComboboxRootContext();

	const emptyRef = useInitialLiveRegionTextMutation<HTMLDivElement>();

	const children = $derived(derivedItems.filteredItems.length === 0 ? childrenProp : undefined);

	const emptyState: ComboboxEmptyState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={emptyState}
	bind:ref
	refs={[store.context.emptyRef, emptyRef]}
	props={mergeProps({ role: 'status', 'aria-live': 'polite', 'aria-atomic': true }, elementProps)}
	{children}
/>
