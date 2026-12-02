<!-- Ported from mui/base-ui packages/react/src/combobox/clear/ComboboxClear.tsx @ v1.9.0 -->
<script lang="ts" module>
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import type { ComboboxClearState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<ComboboxClearState> = {
		...transitionStatusMapping,
		...triggerOpenStateMapping,
	};
</script>

<script lang="ts">
	import {
		useComboboxInputValueContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { getHighlightReason } from '../base/react/utils/getHighlightReason.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxClearProps } from './types.js';

	/**
	 * Clears the value when clicked.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		disabled: disabledProp = false,
		nativeButton = true,
		keepMounted = false,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxClearProps = $props();

	const field = useFieldRootContext();
	const store = useComboboxRootContext();

	const selectionMode = $derived(store.useState('selectionMode'));
	const comboboxDisabled = $derived(store.useState('disabled'));
	const readOnly = $derived(store.useState('readOnly'));
	const open = $derived(store.useState('open'));
	const selectedValue = $derived(store.useState('selectedValue'));
	const hasSelectionChips = $derived(store.useState('hasSelectionChips'));

	const inputValue = useComboboxInputValueContext();

	const visible = $derived.by(() => {
		if (selectionMode === 'none') {
			return inputValue.current !== '';
		}
		if (selectionMode === 'single') {
			return selectedValue != null;
		}
		return hasSelectionChips;
	});

	const disabled = $derived(field.disabled || comboboxDisabled || disabledProp);

	const { buttonRef, getButtonProps } = useButton(() => ({
		native: nativeButton,
		disabled,
	}));

	const transition = useTransitionStatus(() => visible);

	const clearState: ComboboxClearState = $derived({
		disabled,
		visible,
		open,
		transitionStatus: transition.transitionStatus,
	});

	useOpenChangeComplete(() => ({
		open: visible,
		ref: store.context.clearRef,
		onComplete() {
			if (!visible) {
				transition.setMounted(false);
			}
		},
	}));

	const shouldRender = $derived(keepMounted || transition.mounted);
</script>

{#snippet content()}
	{#if children}
		{@render children()}
	{:else}
		x
	{/if}
{/snippet}

{#if shouldRender}
	<RenderElement
		tag="button"
		{render}
		class={className}
		{style}
		state={clearState}
		bind:ref
		refs={[buttonRef, store.context.clearRef]}
		{stateAttributesMapping}
		props={mergeProps(
			{
				tabindex: -1,
				// Avoid stealing focus from the input.
				onmousedown(event: MouseEvent) {
					event.preventDefault();
				},
				onclick(event: MouseEvent) {
					if (disabled || readOnly) {
						return;
					}

					const type = getHighlightReason(event);

					store.context.setInputValue('', createChangeEventDetails(REASONS.clearPress, event));

					if (selectionMode !== 'none') {
						store.context.setSelectedValue(
							Array.isArray(selectedValue) ? [] : null,
							createChangeEventDetails(REASONS.clearPress, event),
						);
						store.context.setIndices({
							activeIndex: null,
							selectedIndex: null,
							type,
							event,
						});
					} else {
						store.context.setIndices({ activeIndex: null, type, event });
					}

					store.context.inputRef.current?.focus();
				},
			},
			elementProps,
			getButtonProps,
		)}
		children={content}
	/>
{/if}
