<!-- Ported from mui/base-ui packages/react/src/select/separator/SelectSeparator.tsx @ v1.9.0 -->
<script lang="ts">
	import ListboxSeparator from '../base/react/utils/ListboxSeparator.svelte';
	import type { SelectSeparatorProps } from './types.js';

	/**
	 * A separator element accessible to screen readers.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let { ref = $bindable(null), ...props }: SelectSeparatorProps = $props();
</script>

<ListboxSeparator {...props} bind:ref />
