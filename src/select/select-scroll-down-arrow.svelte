<!-- Ported from mui/base-ui packages/react/src/select/scroll-down-arrow/SelectScrollDownArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import SelectScrollArrow from './select-scroll-arrow.svelte';
	import type { SelectScrollDownArrowProps } from './types.js';

	/**
	 * An element that scrolls the select popup down when hovered. Does not render when using touch input.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let { ref = $bindable(null), ...props }: SelectScrollDownArrowProps = $props();
</script>

<SelectScrollArrow {...props} bind:ref direction="down" />
