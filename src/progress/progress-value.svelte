<!-- Ported from mui/base-ui packages/react/src/progress/value/ProgressValue.tsx @ v1.9.0 -->
<script lang="ts">
	import { useProgressRootContext } from '../base/react/progress/root/ProgressRootContext.js';
	import { progressStateAttributesMapping } from '../base/react/progress/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ProgressValueProps } from './types.js';

	/**
	 * A text element displaying the current value.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Progress](https://base-ui.com/react/components/progress)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ProgressValueProps = $props();

	const context = useProgressRootContext();

	// Follow `status` rather than re-deriving it: a non-finite `value` is also indeterminate, and
	// has no formatted text to show.
	const indeterminate = $derived(context.state.status === 'indeterminate');
	const formattedValueArg = $derived(indeterminate ? 'indeterminate' : context.formattedValue);
	const formattedValueDisplay = $derived(indeterminate ? null : context.formattedValue);
</script>

{#snippet content()}
	{#if children}
		{@render children(formattedValueArg, context.value)}
	{:else if formattedValueDisplay != null}
		{formattedValueDisplay}
	{/if}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={progressStateAttributesMapping}
	props={mergeProps({ 'aria-hidden': true }, elementProps)}
	children={content}
/>
