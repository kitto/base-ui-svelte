<!-- Ported from mui/base-ui packages/react/src/select/scroll-up-arrow/SelectScrollUpArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import SelectScrollArrow from './select-scroll-arrow.svelte';
	import type { SelectScrollUpArrowProps } from './types.js';

	/**
	 * An element that scrolls the select popup up when hovered. Does not render when using touch input.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let { ref = $bindable(null), ...props }: SelectScrollUpArrowProps = $props();
</script>

<SelectScrollArrow {...props} bind:ref direction="up" />
