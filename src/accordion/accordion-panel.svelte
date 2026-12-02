<!-- Ported from mui/base-ui packages/react/src/accordion/panel/AccordionPanel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { warn } from '../base/utils/warn.js';
	import { useCollapsibleRootContext } from '../base/react/collapsible/root/CollapsibleRootContext.js';
	import { useCollapsiblePanel } from '../base/react/collapsible/panel/useCollapsiblePanel.svelte.js';
	import { useAccordionRootContext } from '../base/react/accordion/root/AccordionRootContext.js';
	import { useAccordionItemContext } from '../base/react/accordion/item/AccordionItemContext.js';
	import { accordionStateAttributesMapping } from '../base/react/accordion/item/stateAttributesMapping.js';
	import * as AccordionPanelCssVars from '../base/react/accordion/panel/AccordionPanelCssVars.js';
	import { resolveStyle } from '../internal/render.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { AccordionPanelProps, AccordionPanelState } from './types.js';

	/**
	 * A collapsible panel with the accordion item contents.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Accordion](https://base-ui.com/react/components/accordion)
	 */
	let {
		class: className,
		hiddenUntilFound: hiddenUntilFoundProp,
		keepMounted: keepMountedProp,
		id: idProp,
		render,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: AccordionPanelProps = $props();

	const root = useAccordionRootContext();
	const collapsible = useCollapsibleRootContext();

	const hiddenUntilFound = $derived(hiddenUntilFoundProp ?? root.hiddenUntilFound);
	const keepMounted = $derived(keepMountedProp ?? root.keepMounted);
	const registeredId = $derived(idProp || undefined);
	const id = $derived(idProp ?? collapsible.defaultPanelId);

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (keepMountedProp === false && hiddenUntilFound) {
				warn(
					'The `keepMounted={false}` prop on an `Accordion.Panel` is ignored when `hiddenUntilFound` is enabled on the panel or root, since the panel must remain mounted while closed.',
				);
			}
		});
	}

	useIsoLayoutEffect(
		() => {
			const currentRegisteredId = registeredId;
			collapsible.setPanelIdState(
				(currentId) => currentRegisteredId ?? (currentId === null ? undefined : currentId),
			);
			return () => {
				collapsible.setPanelIdState((currentId) =>
					currentId === currentRegisteredId ? null : currentId,
				);
			};
		},
		() => [registeredId, collapsible.setPanelIdState],
	);

	const panel = useCollapsiblePanel(() => ({
		hiddenUntilFound,
		id,
		keepMounted,
		mounted: collapsible.mounted,
		onOpenChange: collapsible.onOpenChange,
		open: collapsible.open,
		setMounted: collapsible.setMounted,
		setOpen: collapsible.setOpen,
		transitionStatus: collapsible.transitionStatus,
	}));

	const item = useAccordionItemContext();

	const panelState: AccordionPanelState = $derived({
		...item.state,
		transitionStatus: panel.transitionStatus,
	});

	// The public `style` is merged here rather than by RenderElement, so the temporary
	// `animation-name: none` still wins after the user's inline styles.
	const resolvedStyle = $derived(resolveStyle(style, panelState));
</script>

{#if panel.shouldRender}
	<RenderElement
		tag="div"
		{render}
		class={className}
		state={panelState}
		bind:ref
		refs={[panel.panelRef]}
		stateAttributesMapping={accordionStateAttributesMapping}
		props={mergeProps(
			panel.props,
			{
				'aria-labelledby': item.triggerId,
				role: 'region',
				style: {
					[AccordionPanelCssVars.accordionPanelHeight]:
						panel.height === undefined ? 'auto' : `${panel.height}px`,
					[AccordionPanelCssVars.accordionPanelWidth]:
						panel.width === undefined ? 'auto' : `${panel.width}px`,
				},
			},
			elementProps,
			resolvedStyle ? { style: resolvedStyle } : undefined,
			panel.shouldPreventOpenAnimation ? { style: { animationName: 'none' } } : undefined,
		)}
		{children}
	/>
{/if}
