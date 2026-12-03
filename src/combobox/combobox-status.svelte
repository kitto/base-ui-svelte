<!-- Ported from mui/base-ui packages/react/src/combobox/status/ComboboxStatus.tsx @ v1.9.0 -->
<script lang="ts">
	import { useInitialLiveRegionTextMutation } from '../base/react/internals/useInitialLiveRegionTextMutation.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxStatusProps, ComboboxStatusState } from './types.js';

	/**
	 * Displays a status message whose content changes are announced politely to screen readers.
	 * Useful for conveying the status of an asynchronously loaded list.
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
	}: ComboboxStatusProps = $props();

	const statusRef = useInitialLiveRegionTextMutation<HTMLDivElement>();

	const statusState: ComboboxStatusState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={statusState}
	bind:ref
	refs={[statusRef]}
	props={mergeProps({ role: 'status', 'aria-live': 'polite', 'aria-atomic': true }, elementProps)}
	{children}
/>
