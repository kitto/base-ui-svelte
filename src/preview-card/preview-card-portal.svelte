<!-- Ported from mui/base-ui packages/react/src/preview-card/portal/PreviewCardPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortalLite from '../base/react/utils/FloatingPortalLite.svelte';
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import { setPreviewCardPortalContext } from '../base/react/preview-card/portal/PreviewCardPortalContext.svelte.js';
	import type { PreviewCardPortalProps } from './types.js';

	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: PreviewCardPortalProps = $props();

	const store = usePreviewCardRootContext();
	const mounted = $derived(store.useState('mounted'));

	const shouldRender = $derived(mounted || keepMounted);

	setPreviewCardPortalContext(() => keepMounted);
</script>

{#if shouldRender}
	<FloatingPortalLite bind:ref {...portalProps}>
		{@render children?.()}
	</FloatingPortalLite>
{/if}
