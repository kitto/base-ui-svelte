<!-- Ported from mui/base-ui packages/react/src/filter-dropdown/clear/FilterDropdownClear.test.tsx @ v1.9.0 (ControlledFilterDropdownRoot) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import FilterDropdownRoot from '../../../../src/base/react/filter-dropdown/FilterDropdownRoot.svelte';
	import type { FilterDropdownRootChangeEventDetails } from '../../../../src/base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
	import { NOOP } from '../../../../src/base/utils/empty.js';

	let {
		children,
		initialValue = '',
		onValueChange,
	}: {
		children?: Snippet;
		initialValue?: string;
		onValueChange?: (value: string, eventDetails: FilterDropdownRootChangeEventDetails) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initialValue);
	const listRef: { current: Array<HTMLElement | null> } = { current: [] };

	function getNoActiveIndex() {
		return null;
	}
</script>

<FilterDropdownRoot
	open
	{value}
	{listRef}
	getActiveIndex={getNoActiveIndex}
	setActiveIndex={NOOP}
	onValueChange={(nextValue, eventDetails) => {
		onValueChange?.(nextValue, eventDetails);
		value = nextValue;
	}}
>
	{@render children?.()}
</FilterDropdownRoot>
