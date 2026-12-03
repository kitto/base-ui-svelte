<!-- Ported from mui/base-ui packages/react/src/toolbar/button/ToolbarButton.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { useToolbarGroupContext } from '../base/react/toolbar/group/ToolbarGroupContext.js';
	import type { ToolbarButtonProps, ToolbarButtonState } from './types.js';

	/**
	 * A button that can be used as-is or as a trigger for other components.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Toolbar](https://base-ui.com/react/components/toolbar)
	 */
	let {
		class: className,
		disabled: disabledProp = false,
		focusableWhenDisabled = true,
		render,
		nativeButton,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToolbarButtonProps = $props();

	const toolbarContext = useToolbarRootContext();

	const groupContext = useToolbarGroupContext();

	const disabled = $derived(
		toolbarContext.disabled || (groupContext?.disabled ?? false) || disabledProp,
	);

	const itemMetadata = $derived({ disabled, focusableWhenDisabled });

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		focusableWhenDisabled,
		native: nativeButton,
	}));

	const state: ToolbarButtonState = $derived({
		disabled,
		orientation: toolbarContext.orientation,
		focusable: focusableWhenDisabled,
	});
</script>

<CompositeItem
	tag="button"
	{render}
	class={className}
	{style}
	metadata={itemMetadata}
	{state}
	bind:ref
	refs={[buttonRef]}
	props={[
		elementProps,
		// When a render prop is provided (typically another Base UI component
		// like Menu.Trigger), forward `disabled` so the rendered component can
		// derive its own disabled state. For the default toolbar button, avoid
		// forwarding a `disabled` prop so focusable disabled buttons remain
		// hoverable for interactions like tooltips.
		// TODO: follow up after https://github.com/mui/base-ui/issues/1976#issuecomment-2916905663
		// Svelte: `disabled: false` is passed as `undefined`. React drops `disabled={false}` on a DOM
		// element, while a Svelte spread writes `disabled="false"` onto a custom element.
		render ? { disabled: disabled || undefined } : EMPTY_OBJECT,
		getButtonProps,
	]}
	{children}
/>
