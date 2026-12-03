<!-- Ported from mui/base-ui packages/react/src/select/item-text/SelectItemText.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSelectItemContext } from '../base/react/select/item/SelectItemContext.js';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectItemTextProps, SelectItemTextState } from './types.js';

	/**
	 * A text label of the select item.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectItemTextProps = $props();

	const itemContext = useSelectItemContext();
	const store = useSelectRootContext();

	// Svelte: React re-runs this callback ref when `index` or `selectedByFocus` change; the
	// effect below does the same.
	let node = $state<HTMLElement | null>(null);
	function localRef(element: HTMLElement | null) {
		node = element;
	}

	$effect.pre(() => {
		if (!node) {
			return;
		}

		if (itemContext.index === 0) {
			store.context.firstItemTextRef.current = node;
		}
		if (itemContext.selectedByFocus) {
			store.context.selectedItemTextRef.current = node;
		}
	});

	const textState: SelectItemTextState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={textState}
	bind:ref
	refs={[localRef, itemContext.textRef]}
	props={elementProps}
	{children}
/>
