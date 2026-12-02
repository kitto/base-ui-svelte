<!-- Ported from mui/base-ui packages/react/src/button/Button.tsx @ v1.9.0 -->
<script lang="ts">
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ButtonProps, ButtonState } from './types.js';

	/**
	 * A button component that can be used to trigger actions.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Button](https://base-ui.com/react/components/button)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled = false,
		focusableWhenDisabled = false,
		nativeButton = true,
		children,
		...elementProps
	}: ButtonProps = $props();

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		focusableWhenDisabled,
		native: nativeButton,
	}));

	const state: ButtonState = $derived({ disabled });
</script>

{#snippet content()}
	{@render children?.(state)}
{/snippet}

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[buttonRef]}
	props={mergeProps(elementProps, getButtonProps)}
	children={children ? content : undefined}
/>
