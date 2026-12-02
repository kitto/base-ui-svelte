<!-- Ported from mui/base-ui packages/react/src/collapsible/trigger/CollapsibleTrigger.tsx @ v1.9.0 -->
<script lang="ts">
	import { triggerOpenStateMapping } from '../base/react/utils/collapsibleOpenStateMapping.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { useCollapsibleRootContext } from '../base/react/collapsible/root/CollapsibleRootContext.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { CollapsibleRootState, CollapsibleTriggerProps } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<CollapsibleRootState> = {
		...triggerOpenStateMapping,
		...transitionStatusMapping,
	};

	/**
	 * A button that opens and closes the collapsible panel.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Collapsible](https://base-ui.com/react/components/collapsible)
	 */
	let {
		class: className,
		disabled: disabledProp,
		render,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: CollapsibleTriggerProps = $props();

	const context = useCollapsibleRootContext();

	const disabled = $derived(disabledProp ?? context.disabled);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	refs={[buttonRef]}
	{stateAttributesMapping}
	props={mergeProps(
		{
			'aria-controls': context.open ? context.panelId : undefined,
			'aria-expanded': context.open,
			onclick: context.handleTrigger,
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
