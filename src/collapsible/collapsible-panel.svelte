<!-- Ported from mui/base-ui packages/react/src/collapsible/panel/CollapsiblePanel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { warn } from '../base/utils/warn.js';
	import { useCollapsibleRootContext } from '../base/react/collapsible/root/CollapsibleRootContext.js';
	import { collapsibleStateAttributesMapping } from '../base/react/collapsible/root/stateAttributesMapping.js';
	import { useCollapsiblePanel } from '../base/react/collapsible/panel/useCollapsiblePanel.svelte.js';
	import * as CollapsiblePanelCssVars from '../base/react/collapsible/panel/CollapsiblePanelCssVars.js';
	import { resolveStyle } from '../internal/render.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { CollapsiblePanelProps, CollapsiblePanelState } from './types.js';

	/**
	 * A panel with the collapsible contents.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Collapsible](https://base-ui.com/react/components/collapsible)
	 */
	let {
		class: className,
		hiddenUntilFound: hiddenUntilFoundProp,
		keepMounted: keepMountedProp,
		render,
		id: idProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: CollapsiblePanelProps = $props();

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (hiddenUntilFoundProp && keepMountedProp === false) {
				warn(
					'The `keepMounted={false}` prop on `Collapsible.Panel` is ignored when `hiddenUntilFound` is enabled, since the panel must remain mounted while closed.',
				);
			}
		});
	}

	const context = useCollapsibleRootContext();

	const hiddenUntilFound = $derived(hiddenUntilFoundProp ?? false);
	const keepMounted = $derived(keepMountedProp ?? false);
	const registeredId = $derived(idProp || undefined);
	const id = $derived(registeredId ?? context.defaultPanelId);

	useIsoLayoutEffect(
		() => {
			const currentRegisteredId = registeredId;
			context.setPanelIdState(
				(currentId) => currentRegisteredId ?? (currentId === null ? undefined : currentId),
			);
			return () => {
				context.setPanelIdState((currentId) =>
					currentId === currentRegisteredId ? null : currentId,
				);
			};
		},
		() => [registeredId, context.setPanelIdState],
	);

	const panel = useCollapsiblePanel(() => ({
		hiddenUntilFound,
		id,
		keepMounted,
		mounted: context.mounted,
		onOpenChange: context.onOpenChange,
		open: context.open,
		setMounted: context.setMounted,
		setOpen: context.setOpen,
		transitionStatus: context.transitionStatus,
	}));

	const panelState: CollapsiblePanelState = $derived({
		...context.state,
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
		stateAttributesMapping={collapsibleStateAttributesMapping}
		props={mergeProps(
			panel.props,
			{
				style: {
					[CollapsiblePanelCssVars.collapsiblePanelHeight]:
						panel.height === undefined ? 'auto' : `${panel.height}px`,
					[CollapsiblePanelCssVars.collapsiblePanelWidth]:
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
