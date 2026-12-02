<!-- Ported from mui/base-ui packages/react/src/combobox/separator/ComboboxSeparator.tsx @ v1.9.0 -->
<script lang="ts">
	import ListboxSeparator from '../base/react/utils/ListboxSeparator.svelte';
	import type { ComboboxSeparatorProps } from './types.js';

	/**
	 * A visual separator between items or groups.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let { ref = $bindable(null), ...props }: ComboboxSeparatorProps = $props();
</script>

<ListboxSeparator {...props} bind:ref />
