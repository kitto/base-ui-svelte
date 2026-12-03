<!-- Ported from mui/base-ui packages/react/src/select/portal/SelectPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortal from '../base/react/floating-ui-react/components/FloatingPortal.component.svelte';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import type { SelectPortalProps } from './types.js';

	/**
	 * A portal element that moves the popup to a different part of the DOM.
	 * By default, the portal element is appended to `<body>`.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let { ref = $bindable(null), children, ...portalProps }: SelectPortalProps = $props();

	const store = useSelectRootContext();
	const mounted = $derived(store.useState('mounted'));
	const forceMount = $derived(store.useState('forceMount'));

	const shouldRender = $derived(mounted || forceMount);
</script>

{#if shouldRender}
	<FloatingPortal bind:ref {...portalProps}>
		{@render children?.()}
	</FloatingPortal>
{/if}
