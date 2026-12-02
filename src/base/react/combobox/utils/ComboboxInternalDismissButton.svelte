<!-- Ported from mui/base-ui packages/react/src/combobox/utils/ComboboxInternalDismissButton.tsx @ v1.9.0 -->
<script lang="ts">
	import { visuallyHiddenInput } from '../../../utils/visuallyHidden.js';
	import { useButton } from '../../internals/use-button/useButton.svelte.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import { useComboboxRootContext } from '../root/ComboboxRootContext.js';
	import { mergeProps, styleToString } from '../../../../internal/merge-props.js';

	let { ref }: { ref: { current: HTMLSpanElement | null } } = $props();

	const store = useComboboxRootContext();

	const { buttonRef, getButtonProps } = useButton(() => ({
		native: false,
	}));

	function handleDismiss(event: MouseEvent | KeyboardEvent) {
		store.context.setOpen(
			false,
			createChangeEventDetails(
				REASONS.closePress,
				event,
				event.currentTarget as HTMLElement | undefined,
			),
		);
	}

	const dismissProps = $derived(mergeProps({ onclick: handleDismiss }, getButtonProps));

	function attach(node: HTMLSpanElement) {
		ref.current = node;
		buttonRef(node);
		return () => {
			if (ref.current === node) {
				ref.current = null;
			}
			buttonRef(null);
		};
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span
	{...dismissProps as Record<string, unknown>}
	{@attach attach}
	aria-label="Dismiss"
	tabindex={undefined}
	style={styleToString(visuallyHiddenInput)}
></span>
