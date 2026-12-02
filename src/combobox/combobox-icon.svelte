<!-- Ported from mui/base-ui packages/react/src/combobox/icon/ComboboxIcon.tsx @ v1.9.0 -->
<script lang="ts">
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxIconProps, ComboboxIconState } from './types.js';

	/**
	 * An icon that indicates that the trigger button opens the popup.
	 * Renders a `<span>` element.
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
	}: ComboboxIconProps = $props();

	const iconState: ComboboxIconState = {};
</script>

{#snippet content()}
	{#if children}
		{@render children()}
	{:else}
		▼
	{/if}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={iconState}
	bind:ref
	props={mergeProps({ 'aria-hidden': true }, elementProps)}
	children={content}
/>
