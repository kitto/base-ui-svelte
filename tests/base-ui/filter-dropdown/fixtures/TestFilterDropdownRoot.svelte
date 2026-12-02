<!-- Ported from mui/base-ui packages/react/src/filter-dropdown/root/FilterDropdownRoot.test.tsx @ v1.9.0 (TestFilterDropdownRoot) -->
<script lang="ts">
	import FilterDropdownRoot from '../../../../src/base/react/filter-dropdown/FilterDropdownRoot.svelte';
	import { NOOP } from '../../../../src/base/utils/empty.js';

	let { ...props }: Record<string, any> = $props();

	const listRef: { current: Array<HTMLElement | null> } = { current: [] };

	function getNoActiveIndex() {
		return null;
	}
</script>

<FilterDropdownRoot
	{...props as any}
	{listRef}
	getActiveIndex={getNoActiveIndex}
	setActiveIndex={NOOP}
/>
