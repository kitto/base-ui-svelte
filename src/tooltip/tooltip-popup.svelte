<!-- Ported from mui/base-ui packages/react/src/tooltip/popup/TooltipPopup.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { useTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import { useTooltipPositionerContext } from '../base/react/tooltip/positioner/TooltipPositionerContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import { useHoverFloatingInteraction } from '../base/react/floating-ui-react/hooks/useHoverFloatingInteraction.svelte.js';
	import { FOCUSABLE_POPUP_PROPS } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { TooltipPopupProps, TooltipPopupState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TooltipPopupProps = $props();

	const store = useTooltipRootContext();
	const positioner = useTooltipPositionerContext();

	const open = $derived(store.useState('open'));
	const instantType = $derived(store.useState('instantType'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const popupProps = $derived(store.useState('popupProps'));
	const floatingContext = store.useState('floatingRootContext');
	const disabled = $derived(store.useState('disabled'));
	const closeDelay = $derived(store.useState('closeDelay'));

	useOpenChangeComplete(() => ({
		open,
		ref: store.context.popupRef,
		onComplete() {
			if (untrack(() => open)) {
				store.context.onOpenChangeComplete?.(true);
			}
		},
	}));

	useHoverFloatingInteraction(floatingContext, () => ({
		enabled: !disabled,
		closeDelay,
	}));

	const setPopupElement = store.useStateSetter('popupElement');

	const state: TooltipPopupState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		instant: instantType,
		transitionStatus,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[store.context.popupRef, setPopupElement]}
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		FOCUSABLE_POPUP_PROPS,
		popupProps,
		getDisabledMountTransitionStyles(transitionStatus),
		elementProps,
	)}
	{children}
/>
