<!-- Svelte port of packages/react/src/filter-dropdown/clear/FilterDropdownClear.tsx @ v1.9.0 -->
<script lang="ts">
	import { useButton } from '../internals/use-button/useButton.svelte.js';
	import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../internals/reasons.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import RenderElement from '../../../internal/render-element.svelte';
	import {
		useFilterDropdownRootContext,
		useFilterDropdownValueContext,
	} from './FilterDropdownRootContext.svelte.js';
	import type { FilterDropdownClearProps, FilterDropdownClearState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled: disabledProp = false,
		nativeButton = true,
		children,
		...elementProps
	}: FilterDropdownClearProps = $props();

	const context = useFilterDropdownRootContext();
	const value = useFilterDropdownValueContext();

	const disabled = $derived(context.disabled || disabledProp);
	const visible = $derived(value.current !== '');

	const { buttonRef, getButtonProps } = useButton(() => ({ disabled, native: nativeButton }));

	// `visible` is deliberately absent from the state: the component renders nothing when it is
	// false, so a `data-visible` attribute would be present on every rendered instance.
	const clearState: FilterDropdownClearState = $derived({ disabled });
</script>

<RenderElement
	tag="button"
	enabled={visible}
	{render}
	class={className}
	{style}
	state={clearState}
	bind:ref
	refs={[buttonRef]}
	props={mergeProps(
		{
			tabindex: -1,
			'aria-hidden': true,
			onmousedown(event: MouseEvent) {
				// Avoid stealing focus from the input on pointer interaction.
				event.preventDefault();
			},
			onclick(event: MouseEvent) {
				const eventDetails = createChangeEventDetails(REASONS.clearPress, event);
				context.onValueChange('', eventDetails);
				context.focusOwnerRef.current?.focus({ preventScroll: true });
			},
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
