<!-- Ported from mui/base-ui packages/react/src/toolbar/group/ToolbarGroup.tsx @ v1.9.0 -->
<script lang="ts">
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { setToolbarGroupContext } from '../base/react/toolbar/group/ToolbarGroupContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToolbarGroupProps, ToolbarGroupState } from './types.js';

	/**
	 * Groups several toolbar items or toggles.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Toolbar](https://base-ui.com/react/components/toolbar)
	 */
	let {
		class: className,
		disabled: disabledProp = false,
		render,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToolbarGroupProps = $props();

	const toolbarContext = useToolbarRootContext();

	const disabled = $derived(toolbarContext.disabled || disabledProp);

	setToolbarGroupContext({
		get disabled() {
			return disabled;
		},
	});

	const state: ToolbarGroupState = $derived({
		disabled,
		orientation: toolbarContext.orientation,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={mergeProps({ role: 'group' }, elementProps)}
	{children}
/>
