<!-- Ported from mui/base-ui packages/react/src/popover/title/PopoverTitle.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverTitleProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: PopoverTitleProps = $props();

	const uid = $props.id();
	const store = usePopoverRootContext();

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	store.useSyncedValueWithCleanup('titleElementId', () => id);
</script>

<RenderElement
	tag="h2"
	{render}
	class={className}
	{style}
	bind:ref
	props={mergeProps({ id }, elementProps)}
	{children}
/>
