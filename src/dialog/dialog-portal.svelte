<!-- Ported from mui/base-ui packages/react/src/dialog/portal/DialogPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import { inertValue } from '../base/utils/inertValue.js';
	import FloatingPortal from '../base/react/floating-ui-react/components/FloatingPortal.component.svelte';
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { setDialogPortalContext } from '../base/react/dialog/portal/DialogPortalContext.svelte.js';
	import InternalBackdrop from '../base/react/utils/InternalBackdrop.svelte';
	import type { DialogPortalProps } from './types.js';

	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: DialogPortalProps = $props();

	const store = useDialogRootContext();
	const mounted = $derived(store.useState('mounted'));
	const modal = $derived(store.useState('modal'));
	const open = $derived(store.useState('open'));

	const shouldRender = $derived(mounted || keepMounted);

	setDialogPortalContext(() => keepMounted);
</script>

{#if shouldRender}
	<FloatingPortal bind:ref {...portalProps}>
		{#if mounted && modal === true}
			<InternalBackdrop refs={[store.context.internalBackdropRef]} inert={inertValue(!open)} />
		{/if}
		{@render children?.()}
	</FloatingPortal>
{/if}
