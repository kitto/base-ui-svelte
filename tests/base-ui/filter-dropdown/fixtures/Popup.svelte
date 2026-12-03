<!-- Ported from mui/base-ui packages/react/test/filterDropdown.tsx @ v1.9.0 (Popup) -->
<!-- A menu-shaped host for testing the filter engine without a floating popup or navigation. -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '../../../../src/internal/merge-props.js';
	import { useBaseUiId } from '../../../../src/base/react/internals/useBaseUiId.js';
	import { useFilterDropdownRootContext } from '../../../../src/base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
	import { useMenuFilterPopup } from '../../../../src/base/react/menu/filter-root/useMenuFilterPopup.svelte.js';

	let { id: idProp, children, ...otherProps }: HTMLAttributes<HTMLDivElement> = $props();

	const generatedId = useBaseUiId();
	const id = $derived(idProp ?? generatedId);
	const context = useFilterDropdownRootContext();
	const interactionProps = useMenuFilterPopup(() => 'vertical');
	const merged = $derived(
		mergeProps(
			{ id, role: 'dialog', 'aria-labelledby': context.triggerId },
			interactionProps,
			otherProps,
		),
	);
</script>

<div {...merged}>{@render children?.()}</div>
