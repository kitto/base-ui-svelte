<!-- Ported from mui/base-ui packages/react/src/toggle/Toggle.tsx @ v1.9.0 -->
<script lang="ts" generics="Value extends string">
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { error } from '../base/utils/error.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useToggleGroupContext } from '../base/react/toggle-group/ToggleGroupContext.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergePropsN } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToggleProps, ToggleState } from './types.js';

	/**
	 * A two-state button that can be on or off.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Toggle](https://base-ui.com/react/components/toggle)
	 */
	// `form` never participates in form validation, and the button `type` cannot change.
	let {
		class: className,
		defaultPressed = false,
		disabled: disabledProp = false,
		form: _form,
		onPressedChange,
		pressed: pressedProp = $bindable(),
		render,
		type: _type,
		value: valueProp,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToggleProps<Value> = $props();

	const uid = $props.id();

	// `|| undefined` handles cases, where value is falsy (i.e. "")
	const generatedValue = useBaseUiId(undefined, uid);
	const value: Value = $derived(((valueProp || undefined) ?? generatedValue) as Value);
	const groupContext = useToggleGroupContext<Value>();
	const groupValue = $derived(groupContext?.value ?? []);

	const disabled = $derived((disabledProp || groupContext?.disabled) ?? false);

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (groupContext && valueProp === undefined && groupContext.isValueInitialized) {
				error(
					'A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop.',
					'This will cause issues between the Toggle Group and Toggle values.',
					'Provide the `<Toggle>` with a `value` prop matching the `<ToggleGroup>` values prop type.',
				);
			}
		});
	}

	const pressedState = useControlled({
		controlled: () =>
			groupContext ? value !== undefined && groupValue.indexOf(value) > -1 : pressedProp,
		default: () => defaultPressed,
		name: 'Toggle',
		state: 'pressed',
	});
	const pressed = $derived(pressedState.value);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const state: ToggleState = $derived({
		disabled,
		pressed,
	});

	const toggleProps = $derived([
		{
			'aria-pressed': pressed,
			onclick(event: MouseEvent) {
				const nextPressed = !pressed;
				const details = createChangeEventDetails(REASONS.none, event);

				// `onPressedChange` runs before the group commits so that canceling here
				// can also veto the group value change, which shares this `details` object.
				onPressedChange?.(nextPressed, details);

				if (details.isCanceled) {
					return;
				}

				if (value) {
					groupContext?.setGroupValue?.(value, nextPressed, details);
				}

				if (details.isCanceled) {
					return;
				}

				pressedState.setValue(nextPressed);
				// DIVERGENCE: `pressed` is bindable (PORTING.md), so a controlled toggle writes the
				// new value back to the parent's binding.
				if (pressedProp !== undefined && !groupContext) {
					pressedProp = nextPressed;
				}
			},
		},
		elementProps,
		getButtonProps,
	]);

	// A disabled toggle is natively disabled and cannot hold roving focus.
	// Toolbar reads this metadata to compute its `disabledIndices`.
	const itemMetadata = $derived({ disabled, focusableWhenDisabled: false });
</script>

{#snippet content()}
	{@render children?.(state)}
{/snippet}

{#if groupContext}
	<CompositeItem
		tag="button"
		{render}
		class={className}
		{style}
		metadata={itemMetadata}
		{state}
		bind:ref
		refs={[buttonRef]}
		props={toggleProps}
		children={children ? content : undefined}
	/>
{:else}
	<RenderElement
		tag="button"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[buttonRef]}
		props={mergePropsN(toggleProps)}
		children={children ? content : undefined}
	/>
{/if}
