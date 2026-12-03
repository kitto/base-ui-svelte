<!-- Ported from mui/base-ui packages/react/src/select/value/SelectValue.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import type { SelectValueState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<SelectValueState> = {
		value: () => null,
	};
</script>

<script lang="ts">
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import {
		resolveMultipleLabels,
		resolveSelectedLabel,
	} from '../base/react/internals/resolveValueLabel.js';
	import LabelContent from '../base/react/internals/LabelContent.svelte';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectValueProps } from './types.js';

	/**
	 * A text label of the currently selected item.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		class: className,
		render,
		children: childrenProp,
		placeholder,
		style,
		ref = $bindable(null),
		...elementProps
	}: SelectValueProps = $props();

	const store = useSelectRootContext();

	const value = $derived(store.useState('value'));
	const items = $derived(store.useState('items'));
	const itemToStringLabel = $derived(store.useState('itemToStringLabel'));
	const hasSelectedValue = $derived(store.useState('hasSelectedValue'));

	const shouldCheckNullItemLabel = $derived(
		!hasSelectedValue && placeholder != null && childrenProp == null,
	);
	const hasNullLabel = $derived(store.useState('hasNullItemLabel', shouldCheckNullItemLabel));

	const valueState: SelectValueState = $derived({
		value,
		placeholder: !hasSelectedValue,
	});

	// Svelte: `children` is a snippet that receives the value, the form React's function child takes.
	const label = $derived.by(() => {
		if (childrenProp != null) {
			return undefined;
		}
		if (shouldCheckNullItemLabel && !hasNullLabel) {
			return placeholder;
		}
		if (Array.isArray(value)) {
			return resolveMultipleLabels(value, items, itemToStringLabel);
		}
		return resolveSelectedLabel(value, items, itemToStringLabel);
	});
</script>

{#snippet content()}
	{#if childrenProp}
		{@render childrenProp(value)}
	{:else}
		<LabelContent {label} />
	{/if}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={valueState}
	bind:ref
	refs={[store.context.valueRef]}
	{stateAttributesMapping}
	props={elementProps}
	children={content}
/>
