<!--
	Ported from mui/base-ui packages/react/src/menu/radio-group/MenuRadioGroup.tsx @ v1.9.0
	(`MenuRadioGroupPlain`).
	PORT(pending filter-dropdown): Base UI swaps in the filter implementation's radio group under a
	filter root.
-->
<script lang="ts">
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { setMenuRadioGroupContext } from '../base/react/menu/radio-group/MenuRadioGroupContext.svelte.js';
	import { setMenuGroupContext } from '../base/react/menu/group/MenuGroupContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		MenuRadioGroupChangeEventDetails,
		MenuRadioGroupProps,
		MenuRadioGroupState,
	} from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		value: valueProp = $bindable(),
		defaultValue,
		onValueChange: onValueChangeProp,
		disabled = false,
		'aria-labelledby': ariaLabelledByProp,
		children,
		...elementProps
	}: MenuRadioGroupProps = $props();

	let labelId = $state<string | undefined>(undefined);

	const valueState = useControlled<any>({
		controlled: () => valueProp,
		default: () => defaultValue,
		name: 'MenuRadioGroup',
	});

	function setValue(newValue: any, eventDetails: MenuRadioGroupChangeEventDetails) {
		onValueChangeProp?.(newValue, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		valueState.setValue(newValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled group writes the new value
		// back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = newValue;
		}
	}

	const groupState: MenuRadioGroupState = $derived({ disabled });

	setMenuGroupContext((value) => {
		labelId = typeof value === 'function' ? value(labelId) : value;
	});

	setMenuRadioGroupContext({
		get value() {
			return valueState.value;
		},
		setValue,
		get disabled() {
			return disabled;
		},
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	props={{
		role: 'group',
		'aria-labelledby': ariaLabelledByProp ?? labelId,
		'aria-disabled': disabled || undefined,
		...elementProps,
	}}
	{children}
/>
