<!-- Ported from mui/base-ui packages/react/src/popover/close/PopoverClose.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useClosePartRegistration } from '../base/react/utils/closePart.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverCloseProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled = false,
		nativeButton = true,
		children,
		...elementProps
	}: PopoverCloseProps = $props();

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		focusableWhenDisabled: false,
		native: nativeButton,
	}));

	const store = usePopoverRootContext();
	useClosePartRegistration();

	function handleClick(event: MouseEvent) {
		store.setOpen(false, createChangeEventDetails(REASONS.closePress, event));
	}
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	bind:ref
	refs={[buttonRef]}
	props={mergeProps({ onclick: handleClick }, elementProps, getButtonProps)}
	{children}
/>
