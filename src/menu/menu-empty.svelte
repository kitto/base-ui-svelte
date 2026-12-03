<!--
	Ported from mui/base-ui packages/react/src/menu/empty/MenuEmpty.tsx @ v1.9.0
	Renders its children only when the filter matches no items. Announces changes politely to screen
	readers. Renders a `<div>` element.
-->
<script lang="ts">
	import FilterDropdownEmpty from '../base/react/filter-dropdown/FilterDropdownEmpty.svelte';
	import { useMenuFilterPart } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type { MenuEmptyProps } from './types.js';

	let { ref = $bindable(null), ...props }: MenuEmptyProps = $props();

	useMenuFilterPart('Empty');
</script>

<FilterDropdownEmpty {...props} bind:ref />
