<!-- Ported from mui/base-ui packages/react/src/toast/close/ToastClose.tsx @ v1.9.0 -->
<script lang="ts">
	import { useToastProviderContext } from '../base/react/toast/provider/ToastProviderContext.svelte.js';
	import { useToastRootContext } from '../base/react/toast/root/ToastRootContext.svelte.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastCloseProps, ToastCloseState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled,
		nativeButton = true,
		children,
		...elementProps
	}: ToastCloseProps = $props();

	const store = useToastProviderContext();
	const root = useToastRootContext();

	let hasFocus = $state(false);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const partState: ToastCloseState = $derived({
		type: root.toast.type,
	});
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[buttonRef]}
	props={mergeProps(
		{
			'aria-hidden': !root.expanded && !hasFocus,
			onclick() {
				store.closeToast(root.toast.id);
			},
			onfocusin() {
				hasFocus = true;
			},
			onfocusout() {
				hasFocus = false;
			},
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
