<!--
	Ported from mui/base-ui packages/react/src/menu/group/MenuGroup.tsx @ v1.9.0 (`MenuGroupPlain`).
-->
<script lang="ts">
	import { setMenuGroupContext } from '../base/react/menu/group/MenuGroupContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import { useMenuFilterImpl } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import { useFilterDropdownGroup } from '../base/react/filter-dropdown/useFilterDropdownGroup.svelte.js';
	import type { MenuGroupProps, MenuGroupState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenuGroupProps = $props();

	// Under a filter root, the group hides, label included, once the query filters out all of
	// its items.
	const filterGroup = useMenuFilterImpl() ? useFilterDropdownGroup() : null;
	const hidden = $derived(filterGroup?.hidden || elementProps.hidden || undefined);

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
		hidden,
	}}
	{children}
/>
