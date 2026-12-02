<!-- Ported from mui/base-ui packages/react/src/accordion/trigger/AccordionTrigger.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { triggerOpenStateMapping } from '../base/react/utils/collapsibleOpenStateMapping.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { useCollapsibleRootContext } from '../base/react/collapsible/root/CollapsibleRootContext.js';
	import { useAccordionItemContext } from '../base/react/accordion/item/AccordionItemContext.js';
	import { accordionStateAttributesMapping } from '../base/react/accordion/item/stateAttributesMapping.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { AccordionItemState, AccordionTriggerProps } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<AccordionItemState> = {
		...accordionStateAttributesMapping,
		...triggerOpenStateMapping,
	};

	/**
	 * A button that opens and closes the corresponding panel.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Accordion](https://base-ui.com/react/components/accordion)
	 */
	let {
		disabled: disabledProp,
		class: className,
		id: idProp,
		render,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: AccordionTriggerProps = $props();

	const collapsible = useCollapsibleRootContext();

	const disabled = $derived(disabledProp || collapsible.disabled);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const item = useAccordionItemContext();
	const registeredId = $derived(idProp || undefined);
	const id = $derived(registeredId ?? item.defaultTriggerId);

	useIsoLayoutEffect(
		() => {
			const currentRegisteredId = registeredId;
			item.setTriggerId(
				(currentId) => currentRegisteredId ?? (currentId === null ? undefined : currentId),
			);
			return () => {
				item.setTriggerId((currentId) => (currentId === currentRegisteredId ? null : currentId));
			};
		},
		() => [registeredId, item.setTriggerId],
	);
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={item.state}
	bind:ref
	refs={[buttonRef]}
	{stateAttributesMapping}
	props={mergeProps(
		{
			'aria-controls': collapsible.open ? collapsible.panelId : undefined,
			'aria-expanded': collapsible.open,
			id,
			onclick: collapsible.handleTrigger,
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
