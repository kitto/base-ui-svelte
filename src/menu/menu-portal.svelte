<!-- Ported from mui/base-ui packages/react/src/menu/portal/MenuPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortal from '../base/react/floating-ui-react/components/FloatingPortal.component.svelte';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { setMenuPortalContext } from '../base/react/menu/portal/MenuPortalContext.svelte.js';
	import type { MenuPortalProps } from './types.js';

	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: MenuPortalProps = $props();

	const rootContext = useMenuRootContext();
	const store = rootContext.store;
	const mounted = $derived(store.useState('mounted'));

	const shouldRender = $derived(mounted || keepMounted);

	// The hidden `aria-owns` owner renders here, in the component tree, so the role must be decided
	// by where this portal sits, not by the active trigger. `parent` comes from context (the
	// `Menu.Root` position), unlike the store's `parent`, which a detached trigger overwrites.
	const portalOwnerRole = $derived(
		rootContext.parent.type === 'menu' || rootContext.parent.type === 'menubar'
			? 'group'
			: undefined,
	);

	setMenuPortalContext(() => keepMounted);
</script>

{#if shouldRender}
	<!-- The hidden `aria-owns` owner needs `group` only under role-constrained parents. -->
	<FloatingPortal bind:ref {...portalProps} {portalOwnerRole}>
		{@render children?.()}
	</FloatingPortal>
{/if}
