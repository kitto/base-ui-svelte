<!-- Ported from mui/base-ui packages/react/src/combobox/popup/ComboboxPopup.tsx @ v1.9.0 -->
<script lang="ts">
	import type { InteractionType } from '../base/utils/useEnhancedClickHandler.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import FloatingFocusManager from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import {
		useComboboxFloatingContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useComboboxPositionerContext } from '../base/react/combobox/positioner/ComboboxPositionerContext.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { contains, getTarget } from '../base/react/floating-ui-react/utils/element.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import ComboboxInternalDismissButton from '../base/react/combobox/utils/ComboboxInternalDismissButton.svelte';
	import { getComboboxPopupId } from '../base/react/combobox/root/utils/index.js';
	import { useListEmpty } from '../base/react/combobox/utils/parts.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxPopupProps, ComboboxPopupState } from './types.js';

	/**
	 * A container for the list.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		initialFocus,
		finalFocus,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxPopupProps = $props();

	const store = useComboboxRootContext();
	const positioning = useComboboxPositionerContext();
	const floatingRootContext = useComboboxFloatingContext();

	const mounted = $derived(store.useState('mounted'));
	const open = $derived(store.useState('open'));
	const openMethod = $derived(store.useState('openMethod'));
	const popupProps = $derived(store.useState('popupProps'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const inputInsidePopup = $derived(store.useState('inputInsidePopup'));
	const inputElement = $derived(store.useState('inputElement'));
	const modal = $derived(store.useState('modal'));
	const rootId = $derived(store.useState('id'));

	const getEmpty = useListEmpty();
	const empty = $derived(getEmpty());
	const popupId = $derived(
		(elementProps.id as string | undefined) ??
			(inputInsidePopup ? getComboboxPopupId(rootId) : undefined),
	);

	useIsoLayoutEffect(
		() => {
			// Prefer the rendered DOM id, which a `render` snippet may override.
			store.set('popupId', store.context.popupRef.current?.id || popupId);
			return () => {
				store.set('popupId', undefined);
			};
		},
		() => [store, popupId],
	);

	useOpenChangeComplete(() => ({
		open,
		ref: store.context.popupRef,
		onComplete() {
			if (open) {
				store.context.onOpenChangeComplete(true);
			}
		},
	}));

	const popupState: ComboboxPopupState = $derived({
		open,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
		transitionStatus,
		empty,
	});

	// Default initial focus logic:
	// If opened by touch, focus the popup element to prevent the virtual keyboard from opening
	// (this is required for Android specifically as iOS handles this automatically).
	const computedDefaultInitialFocus = $derived(
		inputInsidePopup
			? (interactionType: InteractionType) =>
					interactionType === 'touch' ? store.context.popupRef.current : inputElement
			: false,
	);

	const resolvedInitialFocus = $derived(
		initialFocus === undefined ? computedDefaultInitialFocus : initialFocus,
	);

	const resolvedFinalFocus = $derived.by(() => {
		if (finalFocus != null) {
			return finalFocus;
		}
		return inputInsidePopup ? undefined : false;
	});

	const focusManagerModal = $derived(!inputInsidePopup || modal);
</script>

<FloatingFocusManager
	context={floatingRootContext}
	disabled={!mounted}
	modal={focusManagerModal}
	openInteractionType={openMethod}
	initialFocus={resolvedInitialFocus as never}
	returnFocus={resolvedFinalFocus as never}
	getInsideElements={() => [
		store.context.startDismissRef.current,
		store.context.endDismissRef.current,
	]}
>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={popupState}
		bind:ref
		refs={[store.context.popupRef]}
		stateAttributesMapping={popupTransitionStateMapping}
		props={mergeProps(
			popupProps,
			{
				id: popupId,
				role: inputInsidePopup ? 'dialog' : 'presentation',
				onfocusin(event: FocusEvent) {
					const target = getTarget(event) as Element | null;
					if (
						openMethod !== 'touch' &&
						(contains(store.state.listElement, target) || target === event.currentTarget)
					) {
						store.context.inputRef.current?.focus();
					}
				},
			},
			getDisabledMountTransitionStyles(transitionStatus),
			elementProps,
		)}
		{children}
	/>
	{#if focusManagerModal}
		<ComboboxInternalDismissButton ref={store.context.endDismissRef} />
	{/if}
</FloatingFocusManager>
