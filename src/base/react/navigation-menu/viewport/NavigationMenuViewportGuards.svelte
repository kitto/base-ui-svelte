<!-- Svelte port of `Guards` in packages/react/src/navigation-menu/viewport/NavigationMenuViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import FocusGuard from '../../utils/FocusGuard.svelte';
	import {
		getNextTabbable,
		getPreviousTabbable,
		isOutsideEvent,
	} from '../../floating-ui-react/utils.js';
	import { useNavigationMenuRootContext } from '../root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuPositionerContext } from '../positioner/NavigationMenuPositionerContext.svelte.js';

	let { children }: { children: Snippet } = $props();

	const root = useNavigationMenuRootContext();
	const hasPositioner = Boolean(useNavigationMenuPositionerContext(true));

	const referenceElement = $derived(root.positionerElement || root.viewportElement);
</script>

{#if !root.floatingRootContext && !hasPositioner}
	{@render children()}
{:else}
	<FocusGuard
		refs={[root.beforeInsideRef]}
		onfocus={(event) => {
			if (referenceElement && isOutsideEvent(event, referenceElement)) {
				getNextTabbable(referenceElement)?.focus();
			} else {
				root.beforeOutsideRef.current?.focus();
			}
		}}
	/>
	{@render children()}
	<FocusGuard
		refs={[root.afterInsideRef]}
		onfocus={(event) => {
			if (referenceElement && isOutsideEvent(event, referenceElement)) {
				getPreviousTabbable(referenceElement)?.focus();
			} else {
				root.afterOutsideRef.current?.focus();
			}
		}}
	/>
{/if}
