<!-- Ported from mui/base-ui packages/react/test/filterDropdown.tsx @ v1.9.0 (List) -->
<script lang="ts">
	import FilterDropdownList from '../../../../src/base/react/filter-dropdown/FilterDropdownList.svelte';
	import { useFilterDropdownRootContext } from '../../../../src/base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
	import { resolvePopupLabel } from '../../../../src/base/react/internals/resolvePopupLabel.js';

	let { ...props }: Record<string, any> = $props();

	const context = useFilterDropdownRootContext();
	const ariaLabelledBy = $derived(resolvePopupLabel(props, null, context.triggerId ?? null));
</script>

<FilterDropdownList role="menu" aria-labelledby={ariaLabelledBy} {...props} />
