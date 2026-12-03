<!-- Ported from mui/base-ui packages/react/src/popover/description/PopoverDescription.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverDescriptionProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: PopoverDescriptionProps = $props();

	const uid = $props.id();
	const store = usePopoverRootContext();

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	store.useSyncedValueWithCleanup('descriptionElementId', () => id);
</script>

<RenderElement
	tag="p"
	{render}
	class={className}
	{style}
	bind:ref
	props={mergeProps({ id }, elementProps)}
	{children}
/>
