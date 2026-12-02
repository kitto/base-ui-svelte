<!--
	Ported from mui/base-ui packages/react/src/fieldset/root/FieldsetRoot.tsx @ v1.9.0
-->
<script lang="ts">
	import {
		setFieldsetRootContext,
		useFieldsetRootContext,
	} from '../base/react/fieldset/root/FieldsetRootContext.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldsetRootProps, FieldsetRootState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled: disabledProp = false,
		children,
		...elementProps
	}: FieldsetRootProps = $props();

	let legendId = $state<string | undefined>(undefined);

	const parent = useFieldsetRootContext(true);
	const disabled = $derived(Boolean(parent?.disabled || disabledProp));

	const rootState: FieldsetRootState = $derived({
		disabled,
	});

	setFieldsetRootContext({
		get legendId() {
			return legendId;
		},
		setLegendId(action) {
			legendId = typeof action === 'function' ? action(legendId) : action;
		},
		get disabled() {
			return disabled;
		},
	});
</script>

<RenderElement
	tag="fieldset"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	props={{ 'aria-labelledby': legendId, disabled, ...elementProps }}
	{children}
/>
