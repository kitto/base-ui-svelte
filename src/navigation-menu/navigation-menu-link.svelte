<!-- Ported from mui/base-ui packages/react/src/navigation-menu/link/NavigationMenuLink.tsx @ v1.9.0 -->
<script lang="ts">
	import { useFloatingTree } from '../base/react/floating-ui-react/components/FloatingTree.svelte.js';
	import {
		useNavigationMenuRootContext,
		useNavigationMenuTreeContext,
	} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { isOutsideMenuEvent } from '../base/react/navigation-menu/utils/isOutsideMenuEvent.js';
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import type { NavigationMenuLinkProps, NavigationMenuLinkState } from './types.js';

	let {
		render,
		class: className,
		style,
		active = false,
		closeOnClick = false,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuLinkProps = $props();

	const root = useNavigationMenuRootContext();
	const getNodeId = useNavigationMenuTreeContext();
	const tree = useFloatingTree();

	const linkState: NavigationMenuLinkState = $derived({
		active,
	});

	const defaultProps = $derived({
		'aria-current': active ? ('page' as const) : undefined,
		tabindex: undefined,
		onclick(event: MouseEvent) {
			if (closeOnClick) {
				root.setValue(null, createChangeEventDetails(REASONS.linkPress, event));
			}
		},
		onfocusout(event: FocusEvent) {
			const popupElement = root.popupElement;
			if (
				root.positionerElement &&
				popupElement &&
				isOutsideMenuEvent(
					{
						currentTarget: event.currentTarget as HTMLElement,
						relatedTarget: event.relatedTarget as HTMLElement | null,
					},
					{ popupElement, rootRef: root.rootRef, tree, nodeId: getNodeId() },
				)
			) {
				root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
			}
		},
	});
</script>

<CompositeItem
	tag="a"
	{render}
	class={className}
	{style}
	state={linkState}
	bind:ref
	props={[defaultProps, elementProps]}
	{children}
/>
