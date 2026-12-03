<!-- Ported from mui/base-ui packages/react/src/dialog/description/DialogDescription.tsx @ v1.9.0 -->
<script lang="ts">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogDescriptionProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: DialogDescriptionProps = $props();

	const uid = $props.id();
	const store = useDialogRootContext();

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
