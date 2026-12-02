<!-- Ported from mui/base-ui packages/react/src/drawer/indent-background/DrawerIndentBackground.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import type { DrawerIndentBackgroundState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<DrawerIndentBackgroundState> = {
		active(value): Record<string, string> | null {
			if (value) {
				return { 'data-active': '' };
			}
			return { 'data-inactive': '' };
		},
	};
</script>

<script lang="ts">
	import { useDrawerProviderContext } from '../base/react/drawer/provider/DrawerProviderContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DrawerIndentBackgroundProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: DrawerIndentBackgroundProps = $props();

	const providerContext = useDrawerProviderContext();
	const active = $derived(providerContext?.active ?? false);

	const partState: DrawerIndentBackgroundState = $derived({
		active,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	{stateAttributesMapping}
	props={elementProps}
	{children}
/>
