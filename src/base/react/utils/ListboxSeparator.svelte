<!--
	Svelte port of packages/react/src/utils/listbox-separator/ListboxSeparator.tsx @ v1.9.0
	A visual separator between items. Renders a `<div>` element.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { Orientation } from '../internals/types.js';
	import type { BaseUIComponentProps } from '../../../internal/render.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import RenderElement from '../../../internal/render-element.svelte';

	interface ListboxSeparatorState {
		orientation: Orientation;
	}

	interface ListboxSeparatorProps
		extends
			Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
			BaseUIComponentProps<ListboxSeparatorState, HTMLDivElement> {
		orientation?: Orientation | undefined;
		children?: Snippet | undefined;
	}

	let {
		class: className,
		render,
		orientation = 'horizontal',
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ListboxSeparatorProps = $props();

	const separatorState: ListboxSeparatorState = $derived({ orientation });
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={separatorState}
	bind:ref
	props={mergeProps({ role: 'presentation' }, elementProps)}
	{children}
/>
