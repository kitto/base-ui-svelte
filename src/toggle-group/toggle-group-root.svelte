<!-- Ported from mui/base-ui packages/react/src/toggle-group/ToggleGroup.tsx @ v1.9.0 -->
<script lang="ts" generics="Value extends string">
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { EMPTY_ARRAY } from '../base/utils/empty.js';
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { useToolbarGroupContext } from '../base/react/toolbar/group/ToolbarGroupContext.js';
	import { setToggleGroupContext } from '../base/react/toggle-group/ToggleGroupContext.js';
	import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import type { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToggleGroupProps, ToggleGroupState } from './types.js';

	/**
	 * Provides a shared state to a series of toggle buttons.
	 *
	 * Documentation: [Base UI Toggle Group](https://base-ui.com/react/components/toggle-group)
	 */
	let {
		defaultValue: defaultValueProp,
		disabled: disabledProp = false,
		loopFocus = true,
		onValueChange,
		orientation = 'horizontal',
		multiple = false,
		value: valueProp = $bindable(),
		class: className,
		render,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToggleGroupProps<Value> = $props();

	const toolbarContext = useToolbarRootContext(true);
	const toolbarGroupContext = useToolbarGroupContext();

	const defaultValue = $derived(defaultValueProp ?? (EMPTY_ARRAY as readonly Value[]));
	// Use the raw prop to distinguish an omitted value from the empty default.
	const isValueInitialized = $derived(valueProp !== undefined || defaultValueProp !== undefined);

	const disabled = $derived(
		(toolbarContext?.disabled ?? false) || (toolbarGroupContext?.disabled ?? false) || disabledProp,
	);

	const valueState = useControlled<readonly Value[]>({
		controlled: () => valueProp,
		default: () => defaultValue,
		name: 'ToggleGroup',
		state: 'value',
	});
	const groupValue = $derived(valueState.value);

	function setGroupValue(
		newValue: Value,
		nextPressed: boolean,
		eventDetails: BaseUIChangeEventDetails<typeof REASONS.none>,
	) {
		let newGroupValue: Value[];
		if (multiple) {
			newGroupValue = groupValue.slice();
			if (nextPressed) {
				newGroupValue.push(newValue);
			} else {
				newGroupValue.splice(groupValue.indexOf(newValue), 1);
			}
		} else {
			newGroupValue = nextPressed ? [newValue] : [];
		}

		onValueChange?.(newGroupValue, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		valueState.setValue(newGroupValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled group writes the new value
		// back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = newGroupValue;
		}
	}

	const state: ToggleGroupState = $derived({ disabled, multiple, orientation });

	setToggleGroupContext({
		get disabled() {
			return disabled;
		},
		setGroupValue,
		get value() {
			return groupValue;
		},
		get isValueInitialized() {
			return isValueInitialized;
		},
	});

	const defaultProps = {
		role: 'group',
	};
</script>

{#snippet content()}
	{@render children?.({ ...state, value: groupValue })}
{/snippet}

{#if toolbarContext}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		props={mergeProps(defaultProps, elementProps)}
		children={children ? content : undefined}
	/>
{:else}
	<CompositeRoot
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		props={[defaultProps, elementProps]}
		{loopFocus}
		enableHomeAndEndKeys
		{orientation}
		children={children ? content : undefined}
	/>
{/if}
