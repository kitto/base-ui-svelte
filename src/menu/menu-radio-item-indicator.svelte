<!-- Ported from mui/base-ui packages/react/src/menu/radio-item-indicator/MenuRadioItemIndicator.tsx @ v1.9.0 -->
<script lang="ts">
	import { useMenuRadioItemContext } from '../base/react/menu/radio-item/MenuRadioItemContext.svelte.js';
	import { itemMapping } from '../base/react/menu/utils/stateAttributesMapping.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuRadioItemIndicatorProps, MenuRadioItemIndicatorState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		keepMounted = false,
		children,
		...elementProps
	}: MenuRadioItemIndicatorProps = $props();

	const item = useMenuRadioItemContext();

	const indicatorRef: { current: HTMLSpanElement | null } = { current: null };

	const transition = useTransitionStatus(() => item.checked);

	useOpenChangeComplete(() => ({
		batch: true,
		enabled: !item.checked,
		open: item.checked,
		ref: indicatorRef,
		onComplete() {
			if (!item.checked) {
				transition.setMounted(false);
			}
		},
	}));

	const state: MenuRadioItemIndicatorState = $derived({
		checked: item.checked,
		disabled: item.disabled,
		highlighted: item.highlighted,
		transitionStatus: transition.transitionStatus,
	});
</script>

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[indicatorRef]}
	stateAttributesMapping={itemMapping}
	props={{
		'aria-hidden': true,
		...elementProps,
	}}
	enabled={keepMounted || transition.mounted}
	{children}
/>
