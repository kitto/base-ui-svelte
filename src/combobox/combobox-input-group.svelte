<!-- Ported from mui/base-ui packages/react/src/combobox/input-group/ComboboxInputGroup.tsx @ v1.9.0 -->
<script lang="ts">
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { triggerStateAttributesMapping } from '../base/react/combobox/utils/stateAttributesMapping.js';
	import { handleInputPress } from '../base/react/combobox/utils/handleInputPress.js';
	import { useListEmpty, usePopupSide } from '../base/react/combobox/utils/parts.js';
	import { contains } from '../base/react/floating-ui-react/utils/element.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxInputGroupProps, ComboboxInputGroupState } from './types.js';

	/**
	 * A wrapper for the input and its associated controls.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxInputGroupProps = $props();

	const field = useFieldRootContext();
	const store = useComboboxRootContext();

	const open = $derived(store.useState('open'));
	const comboboxDisabled = $derived(store.useState('disabled'));
	const readOnly = $derived(store.useState('readOnly'));
	const hasSelectedValue = $derived(store.useState('hasSelectedValue'));
	const selectionMode = $derived(store.useState('selectionMode'));

	const getPopupSide = usePopupSide(store);
	const popupSide = $derived(getPopupSide());
	const disabled = $derived(comboboxDisabled);
	const getListEmpty = useListEmpty();
	const listEmpty = $derived(getListEmpty());
	const placeholder = $derived(selectionMode === 'none' ? false : !hasSelectedValue);

	const groupState: ComboboxInputGroupState = $derived({
		...field.state,
		open,
		disabled,
		readOnly,
		popupSide,
		listEmpty,
		placeholder,
	});

	const setInputGroupElement = store.useStateSetter('inputGroupElement');
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	refs={[setInputGroupElement as (element: HTMLElement | null) => void]}
	stateAttributesMapping={triggerStateAttributesMapping}
	props={mergeProps(
		{
			role: 'group',
			onmousedown(event: MouseEvent) {
				handleInputPress(event, store, disabled, (target) => {
					return contains(store.context.chipsContainerRef.current, target);
				});
			},
		},
		elementProps,
	)}
	{children}
/>
