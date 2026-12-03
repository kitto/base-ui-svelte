<!-- Ported from mui/base-ui packages/react/src/toolbar/root/ToolbarRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import type { CompositeMetadata } from '../base/react/internals/composite/index.js';
	import { setToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import type { ToolbarRootItemMetadata, ToolbarRootProps, ToolbarRootState } from './types.js';

	/**
	 * A container for grouping a set of controls, such as buttons, toggle groups, or menus.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Toolbar](https://base-ui.com/react/components/toolbar)
	 */
	let {
		disabled = false,
		loopFocus,
		orientation = 'horizontal',
		class: className,
		render,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToolbarRootProps = $props();

	let itemMap = $state.raw(new Map<Node, CompositeMetadata<ToolbarRootItemMetadata>>());

	const disabledIndices = $derived.by(() => {
		const output: number[] = [];
		for (const itemMetadata of itemMap.values()) {
			// Only items that are disabled and not focusable when disabled
			// are removed from roving focus.
			if (itemMetadata.disabled && !itemMetadata.focusableWhenDisabled) {
				output.push(itemMetadata.index);
			}
		}
		return output;
	});

	setToolbarRootContext({
		get disabled() {
			return disabled;
		},
		get orientation() {
			return orientation;
		},
	});

	const rootState: ToolbarRootState = $derived({ disabled, orientation });

	const defaultProps = $derived({
		'aria-orientation': orientation,
		role: 'toolbar',
	});

	function onMapChange(newMap: Map<Node, CompositeMetadata<ToolbarRootItemMetadata>>) {
		itemMap = newMap;
	}
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

<CompositeRoot
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	props={[defaultProps, elementProps]}
	{disabledIndices}
	{loopFocus}
	{onMapChange}
	{orientation}
	children={children ? content : undefined}
/>
