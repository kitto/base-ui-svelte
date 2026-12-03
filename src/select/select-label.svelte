<!-- Ported from mui/base-ui packages/react/src/select/label/SelectLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useLabel } from '../base/react/internals/labelable-provider/useLabel.svelte.js';
	import { getDefaultLabelId } from '../base/react/utils/resolveAriaLabelledBy.js';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectLabelProps } from './types.js';

	/**
	 * An accessible label that is automatically associated with the select trigger.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectLabelProps = $props();

	// Keep label id derived from the root and ignore runtime `id` overrides from untyped consumers.
	const elementPropsWithoutId = $derived.by(() => {
		const rest: Record<string, unknown> = { ...elementProps };
		delete rest.id;
		return rest;
	});

	const fieldRootContext = useFieldRootContext();
	const store = useSelectRootContext();

	const triggerElement = $derived(store.useState('triggerElement'));
	const rootId = $derived(store.useState('id'));
	const defaultLabelId = $derived(getDefaultLabelId(rootId));

	const labelProps = useLabel(() => ({
		id: defaultLabelId,
		fallbackControlId: triggerElement?.id ?? rootId,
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
