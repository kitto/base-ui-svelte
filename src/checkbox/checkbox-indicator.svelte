<!--
	Ported from mui/base-ui packages/react/src/checkbox/indicator/CheckboxIndicator.tsx @ v1.9.0
-->
<script lang="ts">
	import { useCheckboxRootContext } from '../base/react/checkbox/root/CheckboxRootContext.js';
	import { getCheckboxStateAttributesMapping } from '../base/react/checkbox/utils/getCheckboxStateAttributesMapping.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { CheckboxIndicatorProps, CheckboxIndicatorState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		keepMounted = false,
		children,
		...elementProps
	}: CheckboxIndicatorProps = $props();

	const rootState = useCheckboxRootContext();

	const rendered = $derived(rootState.checked || rootState.indeterminate);

	const transition = useTransitionStatus(() => rendered);

	const indicatorRef: { current: HTMLElement | null } = { current: null };

	const indicatorState: CheckboxIndicatorState = $derived({
		...rootState,
		transitionStatus: transition.transitionStatus,
	});

	useOpenChangeComplete(() => ({
		batch: true,
		enabled: !rendered,
		open: rendered,
		ref: indicatorRef,
		onComplete() {
			if (!rendered) {
				transition.setMounted(false);
			}
		},
	}));

	const stateAttributesMapping: StateAttributesMapping<CheckboxIndicatorState> = $derived({
		...getCheckboxStateAttributesMapping(indicatorState),
		...transitionStatusMapping,
	});

	const shouldRender = $derived(keepMounted || transition.mounted);
</script>

{#if shouldRender}
	<RenderElement
		tag="span"
		{render}
		class={className}
		{style}
		state={indicatorState}
		bind:ref
		refs={[indicatorRef]}
		{stateAttributesMapping}
		props={elementProps}
		{children}
	/>
{/if}
