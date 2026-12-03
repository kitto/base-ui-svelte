<!-- Ported from mui/base-ui packages/react/src/popover/portal/PopoverPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortal from '../base/react/floating-ui-react/components/FloatingPortal.component.svelte';
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { setPopoverPortalContext } from '../base/react/popover/portal/PopoverPortalContext.svelte.js';
	import type { PopoverPortalProps } from './types.js';

	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: PopoverPortalProps = $props();

	const store = usePopoverRootContext();
	const mounted = $derived(store.useState('mounted'));

	const shouldRender = $derived(mounted || keepMounted);

	setPopoverPortalContext(() => keepMounted);
</script>

{#if shouldRender}
	<FloatingPortal bind:ref {...portalProps}>
		{@render children?.()}
	</FloatingPortal>
{/if}
