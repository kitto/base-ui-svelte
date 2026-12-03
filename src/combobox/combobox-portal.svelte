<!-- Ported from mui/base-ui packages/react/src/combobox/portal/ComboboxPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortal from '../base/react/floating-ui-react/components/FloatingPortal.component.svelte';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { setComboboxPortalContext } from '../base/react/combobox/portal/ComboboxPortalContext.js';
	import type { ComboboxPortalProps } from './types.js';

	/**
	 * A portal element that moves the popup to a different part of the DOM.
	 * By default, the portal element is appended to `<body>`.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		keepMounted = false,
		ref = $bindable(null),
		children,
		...portalProps
	}: ComboboxPortalProps = $props();

	const store = useComboboxRootContext();

	const mounted = $derived(store.useState('mounted'));
	const forceMounted = $derived(store.useState('forceMounted'));

	const shouldRender = $derived(mounted || keepMounted || forceMounted);

	setComboboxPortalContext({
		get current() {
			return keepMounted;
		},
	});
</script>

{#if shouldRender}
	<FloatingPortal bind:ref {...portalProps}>
		{@render children?.()}
	</FloatingPortal>
{/if}
