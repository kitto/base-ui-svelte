<!-- Ported from mui/base-ui packages/react/src/combobox/label/ComboboxLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { error } from '../base/utils/error.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useLabel } from '../base/react/internals/labelable-provider/useLabel.svelte.js';
	import { getDefaultLabelId } from '../base/react/utils/resolveAriaLabelledBy.js';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxLabelProps } from './types.js';

	/**
	 * An accessible label that is automatically associated with the combobox trigger.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxLabelProps = $props();

	// Keep label id derived from the root and ignore runtime `id` overrides from untyped consumers.
	const elementPropsWithoutId = $derived.by(() => {
		const rest: Record<string, unknown> = { ...elementProps };
		delete rest.id;
		return rest;
	});

	const fieldRootContext = useFieldRootContext();
	const store = useComboboxRootContext();

	const inputInsidePopup = $derived(store.useState('inputInsidePopup'));
	const triggerElement = $derived(store.useState('triggerElement'));
	const inputElement = $derived(store.useState('inputElement'));
	const rootId = $derived(store.useState('id'));
	const defaultLabelId = $derived(getDefaultLabelId(rootId));

	const localControlId = $derived(triggerElement?.id ?? (inputInsidePopup ? rootId : undefined));

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (!inputElement || inputInsidePopup) {
				return;
			}

			const message =
				'<Combobox.Label> labels <Combobox.Trigger> only. ' +
				'When <Combobox.Input> is the form control, use a native <label> or <Field.Label> instead.';
			error(message);
		});
	}

	const labelProps = useLabel(() => ({
		id: defaultLabelId,
		fallbackControlId: localControlId,
		setLabelId(nextLabelId) {
			const resolvedLabelId =
				typeof nextLabelId === 'function' ? nextLabelId(store.state.labelId) : nextLabelId;
			store.set('labelId', resolvedLabelId);
		},
	}));
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={fieldRootContext.state}
	bind:ref
	stateAttributesMapping={fieldValidityMapping}
	props={mergeProps(labelProps(), elementPropsWithoutId)}
	{children}
/>
