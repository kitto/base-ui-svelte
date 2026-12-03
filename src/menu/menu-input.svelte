<!--
	Ported from mui/base-ui packages/react/src/menu/input/MenuInput.tsx @ v1.9.0
	A text input that filters the menu's items. Holds real focus while the list is navigated with
	`aria-activedescendant`. Renders an `<input>` element.
-->
<script lang="ts">
	import { ownerDocument } from '../base/utils/owner.js';
	import { activeElement } from '../base/utils/shadowDom.js';
	import FilterDropdownInput from '../base/react/filter-dropdown/FilterDropdownInput.svelte';
	import { useFilterDropdownValueContext } from '../base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
	import { useMenuFilterKeyDown } from '../base/react/menu/filter-root/useMenuFilterKeyDown.svelte.js';
	import { useMenuFilterPart } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import type { MenuInputProps } from './types.js';

	let { ref = $bindable(null), ...componentProps }: MenuInputProps = $props();

	useMenuFilterPart('Input');
	const { store } = useMenuRootContext();
	const value = useFilterDropdownValueContext();

	const inputProps = $derived(store.useState('inputProps'));
	const navigationProps = $derived.by(() => {
		const { onkeydown: _onkeydown, ...rest } = inputProps as Record<string, unknown>;
		return rest;
	});
	const activeItemId = $derived(store.useState('highlightedItemId'));

	const handleKeyDown = useMenuFilterKeyDown(() => value.current !== '');

	// Ref changes cover input removal without blur.
	function handleInputRef(input: HTMLElement | null) {
		store.set('inputFocused', input !== null && activeElement(ownerDocument(input)) === input);
	}

	const mergedProps = $derived(
		mergeProps(
			{
				onkeydown: handleKeyDown,
				onfocus() {
					store.set('inputFocused', true);
				},
				onblur() {
					store.set('inputFocused', false);
				},
			},
			componentProps,
		),
	);
</script>

<FilterDropdownInput
	{...mergedProps as MenuInputProps}
	{activeItemId}
	{navigationProps}
	refs={[handleInputRef]}
	bind:ref
/>
