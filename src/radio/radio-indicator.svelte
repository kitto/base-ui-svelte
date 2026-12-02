<!--
	Ported from mui/base-ui packages/react/src/radio/indicator/RadioIndicator.tsx @ v1.9.0
-->
<script lang="ts">
	import { useRadioRootContext } from '../base/react/radio/root/RadioRootContext.js';
	import { stateAttributesMapping } from '../base/react/radio/utils/stateAttributesMapping.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { RadioIndicatorProps, RadioIndicatorState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		keepMounted = false,
		children,
		...elementProps
	}: RadioIndicatorProps = $props();

	const rootState = useRadioRootContext();

	const rendered = $derived(rootState.checked);

	const transition = useTransitionStatus(() => rendered);

	const indicatorState: RadioIndicatorState = $derived({
		...rootState,
		transitionStatus: transition.transitionStatus,
	});

	const indicatorRef: { current: HTMLElement | null } = { current: null };

	const shouldRender = $derived(keepMounted || transition.mounted);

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
