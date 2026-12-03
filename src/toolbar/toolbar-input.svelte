<!-- Ported from mui/base-ui packages/react/src/toolbar/input/ToolbarInput.tsx @ v1.9.0 -->
<script lang="ts">
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { useFocusableWhenDisabled } from '../base/react/utils/useFocusableWhenDisabled.js';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { useToolbarGroupContext } from '../base/react/toolbar/group/ToolbarGroupContext.js';
	import type { ToolbarInputProps, ToolbarInputState } from './types.js';

	/**
	 * A native input element that integrates with Toolbar keyboard navigation.
	 * Renders an `<input>` element.
	 *
	 * Documentation: [Base UI Toolbar](https://base-ui.com/react/components/toolbar)
	 */
	let {
		class: className,
		focusableWhenDisabled = true,
		render,
		disabled: disabledProp = false,
		style,
		ref = $bindable(null),
		value = $bindable(),
		...elementProps
	}: ToolbarInputProps = $props();

	const toolbarContext = useToolbarRootContext();

	const groupContext = useToolbarGroupContext();

	const disabled = $derived(
		toolbarContext.disabled || (groupContext?.disabled ?? false) || disabledProp,
	);

	const itemMetadata = $derived({ disabled, focusableWhenDisabled });

	const focusableWhenDisabledProps = $derived(
		useFocusableWhenDisabled({
			composite: true,
			disabled,
			focusableWhenDisabled,
			isNativeButton: false,
		}).props,
	);

	const state: ToolbarInputState = $derived({
		disabled,
		orientation: toolbarContext.orientation,
		focusable: focusableWhenDisabled,
	});

	function preventWhenDisabled(event: Event) {
		if (disabled) {
			event.preventDefault();
		}
	}

	// DIVERGENCE: `value` is bindable, as in base-ui-svelte (PORTING.md). Base UI's input takes the
	// native `value` attribute. The binding is only written while the parent passes a value.
	const valueProps = $derived(
		value === undefined
			? {}
			: {
					value,
					oninput(event: Event) {
						value = (event.currentTarget as HTMLInputElement).value;
					},
				},
	);

	const defaultProps = {
		onclick: preventWhenDisabled,
		onpointerdown: preventWhenDisabled,
	};
</script>

<CompositeItem
	tag="input"
	{render}
	class={className}
	{style}
	metadata={itemMetadata}
	{state}
	bind:ref
	props={[defaultProps, valueProps, elementProps, focusableWhenDisabledProps]}
/>
