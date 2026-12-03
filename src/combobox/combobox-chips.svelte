<!-- Ported from mui/base-ui packages/react/src/combobox/chips/ComboboxChips.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { setComboboxChipsContext } from '../base/react/combobox/chips/ComboboxChipsContext.js';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { handleInputPress } from '../base/react/combobox/utils/handleInputPress.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxChipsProps, ComboboxChipsState } from './types.js';

	/**
	 * A container for the chips in a multiselectable input.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxChipsProps = $props();

	const store = useComboboxRootContext();

	const hasSelectionChips = $derived(store.useState('hasSelectionChips'));

	const chipsRef: { current: Array<HTMLButtonElement | null> } = { current: [] };

	setComboboxChipsContext({ chipsRef });

	const chipsState: ComboboxChipsState = {};
</script>

<CompositeList elementsRef={chipsRef}>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={chipsState}
		bind:ref
		refs={[store.context.chipsContainerRef]}
		props={mergeProps(
			// NVDA enters browse mode instead of staying in focus mode when navigating with
			// arrow keys inside a container unless it has a toolbar role.
			hasSelectionChips ? { role: 'toolbar' } : EMPTY_OBJECT,
			{
				onmousedown(event: MouseEvent) {
					handleInputPress(event, store, store.state.disabled);
				},
			},
			elementProps,
		)}
		{children}
	/>
</CompositeList>
