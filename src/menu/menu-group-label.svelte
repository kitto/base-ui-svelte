<!-- Ported from mui/base-ui packages/react/src/menu/group-label/MenuGroupLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useMenuGroupRootContext } from '../base/react/menu/group/MenuGroupContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuGroupLabelProps, MenuGroupLabelState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: MenuGroupLabelProps = $props();

	const uid = $props.id();
	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const setLabelId = useMenuGroupRootContext();

	useIsoLayoutEffect(
		() => {
			const currentLabelId = id;
			setLabelId(currentLabelId);
			return () => {
				setLabelId((currentId) => (currentId === currentLabelId ? undefined : currentId));
			};
		},
		() => [id],
	);

	const state: MenuGroupLabelState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={{
		id,
		'aria-hidden': true,
		...elementProps,
	}}
	{children}
/>
