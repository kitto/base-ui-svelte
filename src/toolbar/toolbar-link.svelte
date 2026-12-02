<!-- Ported from mui/base-ui packages/react/src/toolbar/link/ToolbarLink.tsx @ v1.9.0 -->
<script lang="ts" module>
	const TOOLBAR_LINK_METADATA = {
		// Links cannot be disabled, but they still occupy a focusable composite item slot.
		disabled: false,
		focusableWhenDisabled: true,
	};
</script>

<script lang="ts">
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import type { ToolbarLinkProps, ToolbarLinkState } from './types.js';

	/**
	 * A link component.
	 * Renders an `<a>` element.
	 *
	 * Documentation: [Base UI Toolbar](https://base-ui.com/react/components/toolbar)
	 */
	let {
		class: className,
		render,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToolbarLinkProps = $props();

	const toolbarContext = useToolbarRootContext();

	const state: ToolbarLinkState = $derived({ orientation: toolbarContext.orientation });
</script>

<CompositeItem
	tag="a"
	{render}
	class={className}
	{style}
	metadata={TOOLBAR_LINK_METADATA}
	{state}
	bind:ref
	props={[elementProps]}
	{children}
/>
