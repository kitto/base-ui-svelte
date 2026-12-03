<!--
	Ported from mui/base-ui packages/react/src/menu/group/MenuGroup.tsx @ v1.9.0 (`MenuGroupPlain`).
	PORT(pending filter-dropdown): Base UI swaps in the filter implementation's group under a filter
	root.
-->
<script lang="ts">
	import { setMenuGroupContext } from '../base/react/menu/group/MenuGroupContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuGroupProps, MenuGroupState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenuGroupProps = $props();

	let labelId = $state<string | undefined>(undefined);

	setMenuGroupContext((value) => {
		labelId = typeof value === 'function' ? value(labelId) : value;
	});

	const groupState: MenuGroupState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	props={{
		role: 'group',
		'aria-labelledby': labelId,
		...elementProps,
	}}
	{children}
/>
