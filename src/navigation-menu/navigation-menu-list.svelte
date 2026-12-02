<!-- Ported from mui/base-ui packages/react/src/navigation-menu/list/NavigationMenuList.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import type { ElementProps } from '../base/react/floating-ui-react/types.js';
	import { getEmptyRootContext } from '../base/react/floating-ui-react/utils/getEmptyRootContext.js';
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import {
		useNavigationMenuRootContext,
		useNavigationMenuTreeContext,
	} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { setNavigationMenuDismissContext } from '../base/react/navigation-menu/list/NavigationMenuDismissContext.svelte.js';
	import NavigationMenuListInteractions from '../base/react/navigation-menu/list/NavigationMenuListInteractions.svelte';
	import { mergePropsN } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuListProps, NavigationMenuListState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuListProps = $props();

	const getNodeId = useNavigationMenuTreeContext();
	const root = useNavigationMenuRootContext();

	const fallbackContext = getEmptyRootContext();
	const context = $derived(root.floatingRootContext || fallbackContext);
	const interactionsEnabled = $derived(root.positionerElement != null || root.value == null);
	const hoverInteractionsEnabled = $derived(
		root.positionerElement != null || root.viewportElement != null || root.value == null,
	);

	let dismiss = $state.raw<ElementProps | undefined>(undefined);
	const dismissProps = $derived(root.floatingRootContext ? dismiss : undefined);

	setNavigationMenuDismissContext(() => dismissProps);

	const listState: NavigationMenuListState = $derived({
		open: root.open,
	});

	// `stopEventPropagation` won't stop the propagation if the end of the list is reached,
	// but we want to block it in this case.
	// When nested, skip this handler so arrow keys can reach the parent CompositeRoot.
	const defaultProps = $derived(
		root.nested
			? EMPTY_OBJECT
			: {
					onkeydown(event: KeyboardEvent) {
						const orientation = root.orientation;
						const shouldStop =
							(orientation === 'horizontal' &&
								(event.key === 'ArrowLeft' || event.key === 'ArrowRight')) ||
							(orientation === 'vertical' &&
								(event.key === 'ArrowUp' || event.key === 'ArrowDown'));

						if (shouldStop) {
							event.stopPropagation();
						}
					},
				},
	);

	const listProps = $derived([dismissProps?.floating || EMPTY_OBJECT, defaultProps, elementProps]);
</script>

{#key context}
	<NavigationMenuListInteractions
		store={context}
		hoverEnabled={Boolean(root.floatingRootContext) && hoverInteractionsEnabled}
		dismissEnabled={interactionsEnabled}
		closeDelay={root.closeDelay}
		nodeId={getNodeId()}
		onDismissProps={(props) => {
			dismiss = props;
		}}
	/>
{/key}

<!--
	When nested, skip the CompositeRoot wrapper so that triggers can participate
	in the parent Content's composite navigation context. The key propagation
	guard is already omitted through `defaultProps` above.
-->
{#if root.nested}
	<RenderElement
		tag="ul"
		{render}
		class={className}
		{style}
		state={listState}
		bind:ref
		props={mergePropsN(listProps)}
		{children}
	/>
{:else}
	<CompositeRoot
		tag="ul"
		{render}
		class={className}
		{style}
		state={listState}
		bind:ref
		props={listProps}
		loopFocus={false}
		orientation={root.orientation}
		{children}
	/>
{/if}
