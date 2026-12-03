<!-- Ported from mui/base-ui packages/react/src/combobox/row/ComboboxRow.tsx @ v1.9.0 -->
<script lang="ts">
	import { setComboboxRowContext } from '../base/react/combobox/row/ComboboxRowContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxRowProps, ComboboxRowState } from './types.js';

	/**
	 * Displays a single row of items in a grid list.
	 * Enable `grid` on the root component to turn the listbox into a grid.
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
	}: ComboboxRowProps = $props();

	setComboboxRowContext(true);

	const rowState: ComboboxRowState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={rowState}
	bind:ref
	props={mergeProps({ role: 'row' }, elementProps)}
	{children}
/>
