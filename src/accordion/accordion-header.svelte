<!-- Ported from mui/base-ui packages/react/src/accordion/header/AccordionHeader.tsx @ v1.9.0 -->
<script lang="ts">
	import { useAccordionItemContext } from '../base/react/accordion/item/AccordionItemContext.js';
	import { accordionStateAttributesMapping } from '../base/react/accordion/item/stateAttributesMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { AccordionHeaderProps } from './types.js';

	/**
	 * A heading that labels the corresponding panel.
	 * Renders an `<h3>` element.
	 *
	 * Documentation: [Base UI Accordion](https://base-ui.com/react/components/accordion)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: AccordionHeaderProps = $props();

	const item = useAccordionItemContext();
</script>

<RenderElement
	tag="h3"
	{render}
	class={className}
	{style}
	state={item.state}
	bind:ref
	stateAttributesMapping={accordionStateAttributesMapping}
	props={elementProps}
	{children}
/>
