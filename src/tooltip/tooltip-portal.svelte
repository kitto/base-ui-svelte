<!-- Ported from mui/base-ui packages/react/src/tooltip/portal/TooltipPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortalLite from '../base/react/utils/FloatingPortalLite.svelte';
	import { useTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import { setTooltipPortalContext } from '../base/react/tooltip/portal/TooltipPortalContext.svelte.js';
	import type { TooltipPortalProps } from './types.js';

	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: TooltipPortalProps = $props();

	const store = useTooltipRootContext();
	const mounted = $derived(store.useState('mounted'));

	const shouldRender = $derived(mounted || keepMounted);

	setTooltipPortalContext(() => keepMounted);
</script>

{#if shouldRender}
	<FloatingPortalLite bind:ref {...portalProps}>
		{@render children?.()}
	</FloatingPortalLite>
{/if}
