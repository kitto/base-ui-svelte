<!--
	Ported from mui/base-ui packages/react/src/menu/filter-provider/MenuFilterProvider.tsx @ v1.9.0
	Enables filtering for the menu or submenu it wraps. Add `Menu.Input` to the popup and place its
	items in `Menu.List`. Wrap each searchable submenu in its own provider. Doesn't render its own
	HTML element.
-->
<script lang="ts">
	import { setMenuFilterProviderContext } from '../base/react/menu/filter-provider/MenuFilterProviderContext.svelte.js';
	import type { FilterDropdownRootChangeEventDetails } from '../base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
	import type { MenuFilterProviderProps } from './types.js';

	let {
		children,
		filter,
		value = $bindable(),
		defaultValue,
		onValueChange,
		autoHighlight,
		locale,
	}: MenuFilterProviderProps = $props();

	// The bound value before the latest change was reported, so a parent that set `value` itself
	// inside `onValueChange` keeps what it set.
	let valueBeforeChange: string | undefined;

	function handleValueChange(next: string, eventDetails: FilterDropdownRootChangeEventDetails) {
		valueBeforeChange = value;
		onValueChange?.(next, eventDetails);
	}

	function commitValue(next: string) {
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled query writes the accepted
		// value back to the parent's binding.
		if (value !== undefined && value === valueBeforeChange) {
			value = next;
		}
	}

	setMenuFilterProviderContext({
		options: {
			get filter() {
				return filter;
			},
			get value() {
				return value;
			},
			get defaultValue() {
				return defaultValue;
			},
			get onValueChange() {
				return handleValueChange;
			},
			get onValueCommit() {
				return commitValue;
			},
			get autoHighlight() {
				return autoHighlight;
			},
			get locale() {
				return locale;
			},
		},
	});
</script>

{@render children?.()}
