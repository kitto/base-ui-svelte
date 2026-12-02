<!-- Ported from mui/base-ui packages/react/src/toolbar/separator/ToolbarSeparator.tsx @ v1.9.0 -->
<script lang="ts">
	import Separator from '../separator/separator-root.svelte';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import type { ToolbarSeparatorProps } from './types.js';

	/**
	 * A separator element accessible to screen readers.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Toolbar](https://base-ui.com/react/components/toolbar)
	 */
	let { ref = $bindable(null), ...props }: ToolbarSeparatorProps = $props();

	const context = useToolbarRootContext();

	const orientation = $derived(context.orientation === 'vertical' ? 'horizontal' : 'vertical');
</script>

<Separator {orientation} {...props} bind:ref />
