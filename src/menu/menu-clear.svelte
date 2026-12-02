<!--
	Ported from mui/base-ui packages/react/src/menu/clear/MenuClear.tsx @ v1.9.0
	Clears the filter query when pressed. Renders a `<button>` element while the query isn't empty.
-->
<script lang="ts">
	import FilterDropdownClear from '../base/react/filter-dropdown/FilterDropdownClear.svelte';
	import { useMenuFilterPart } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type { MenuClearProps } from './types.js';

	let { ref = $bindable(null), ...props }: MenuClearProps = $props();

	useMenuFilterPart('Clear');
</script>

<FilterDropdownClear {...props} bind:ref />
