<!-- Ported from mui/base-ui packages/react/src/select/icon/SelectIcon.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectIconProps, SelectIconState } from './types.js';

	/**
	 * An icon that indicates that the trigger button opens a select popup.
	 * Renders a `<span>` element.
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
	}: SelectIconProps = $props();

	const store = useSelectRootContext();
	const open = $derived(store.useState('open'));

	const iconState: SelectIconState = $derived({
		open,
	});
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
	stateAttributesMapping={triggerOpenStateMapping}
	props={mergeProps({ 'aria-hidden': true }, elementProps)}
	children={content}
/>
