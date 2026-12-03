<!--
	Svelte-only. The floating interactions of packages/react/src/navigation-menu/list/NavigationMenuList.tsx @ v1.9.0.
	PORT: `useDismiss` and `useHoverFloatingInteraction` bind to one store at init, while the List
	follows the active trigger's store. The List keys this component on the store, so each store
	gets its own hooks, as React re-runs them with the new context.
-->
<script lang="ts">
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { useHoverFloatingInteraction } from '../../floating-ui-react/hooks/useHoverFloatingInteraction.svelte.js';
	import type { ElementProps, FloatingRootContext } from '../../floating-ui-react/types.js';
	import { closest, getTarget } from '../../floating-ui-react/utils.js';
	import { NAVIGATION_MENU_TRIGGER_IDENTIFIER } from '../utils/constants.js';

	let {
		store,
		hoverEnabled,
		dismissEnabled,
		closeDelay,
		nodeId,
		onDismissProps,
	}: {
		store: FloatingRootContext;
		hoverEnabled: boolean;
		dismissEnabled: boolean;
		closeDelay: number;
		nodeId: string | undefined;
		onDismissProps: (props: ElementProps) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	useHoverFloatingInteraction(store, () => ({
		enabled: hoverEnabled,
		closeDelay,
		nodeId,
	}));

	// svelte-ignore state_referenced_locally
	const dismiss = useDismiss(store, () => ({
		enabled: dismissEnabled,
		outsidePressEvent: 'intentional',
		outsidePress(event) {
			const target = getTarget(event) as HTMLElement | null;
			const closestNavigationMenuTrigger = closest(
				target,
				`[${NAVIGATION_MENU_TRIGGER_IDENTIFIER}]`,
			);
			return closestNavigationMenuTrigger === null;
		},
	}));

	// svelte-ignore state_referenced_locally
	onDismissProps(dismiss);
</script>
