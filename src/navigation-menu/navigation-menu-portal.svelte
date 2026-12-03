<!-- Ported from mui/base-ui packages/react/src/navigation-menu/portal/NavigationMenuPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortal from '../base/react/floating-ui-react/components/FloatingPortal.component.svelte';
	import { useNavigationMenuRootContext } from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { setNavigationMenuPortalContext } from '../base/react/navigation-menu/portal/NavigationMenuPortalContext.svelte.js';
	import type { NavigationMenuPortalProps } from './types.js';

	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: NavigationMenuPortalProps = $props();

	const root = useNavigationMenuRootContext();

	const shouldRender = $derived(root.mounted || keepMounted);

	setNavigationMenuPortalContext(() => keepMounted);
</script>

{#if shouldRender}
	<FloatingPortal bind:ref {...portalProps}>
		{@render children?.()}
	</FloatingPortal>
{/if}
