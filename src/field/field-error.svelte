<!--
	Ported from mui/base-ui packages/react/src/field/error/FieldError.tsx @ v1.9.0
	Svelte: `children` replaces the error message, as a React child does. Without it the part renders
	the message, or a list when there are several.
-->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { registerMessageId } from '../base/react/internals/labelable-provider/registerMessageId.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldErrorProps, FieldErrorState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<FieldErrorState> = {
		...fieldValidityMapping,
		...transitionStatusMapping,
	};

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		match,
		children,
		...elementProps
	}: FieldErrorProps = $props();

	const uid = $props.id();
	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const field = useFieldRootContext(false);
	const { setMessageIds } = useLabelableContext();

	const form = useFormContext();

	const formError = $derived(
		field.name && Object.hasOwn(form.errors, field.name) ? form.errors[field.name] : null,
	);
	const hasFormError = $derived(!!(Array.isArray(formError) ? formError.length : formError));
	const hasSpecificMatch = $derived(typeof match === 'string');

	const rendered = $derived.by(() => {
		if (match === true) {
			return true;
		}
		if (field.state.disabled) {
			return false;
		}
		if (typeof match === 'string') {
			return Boolean(field.validityData.state[match as keyof typeof field.validityData.state]);
		}
		return hasFormError || field.validityData.state.valid === false;
	});

	const transition = useTransitionStatus(() => rendered);

	useIsoLayoutEffect(
		() => {
			const current = id;
			if (!rendered || !current) {
				return undefined;
			}

			// Svelte: see registerMessageId for why this is not a plain concat and filter.
			return registerMessageId(setMessageIds, current);
		},
		() => [rendered, id, setMessageIds],
	);

	const errorRef: { current: HTMLElement | null } = { current: null };

	const error = $derived.by((): string | string[] | null | undefined => {
		if (!hasSpecificMatch && hasFormError) {
			return formError;
		}
		if (field.validityData.errors.length > 1) {
			return field.validityData.errors;
		}
		return field.validityData.error;
	});

	// The message last shown, kept while the error animates out.
	let lastRenderedMessage = $state<string | string[] | null | undefined>(null);
	$effect.pre(() => {
		if (rendered) {
			lastRenderedMessage = error;
		}
	});

	const message = $derived(rendered ? error : lastRenderedMessage);

	useOpenChangeComplete(() => ({
		open: rendered,
		ref: errorRef,
		onComplete() {
			if (!rendered) {
				transition.setMounted(false);
			}
		},
	}));

	const errorState: FieldErrorState = $derived({
		...field.state,
		transitionStatus: transition.transitionStatus,
	});
</script>

{#snippet content()}
	{#if children}
		{@render children()}
	{:else if Array.isArray(message)}
		{#if message.length > 1}
			<ul>
				<!-- Svelte: keyed by position, since two messages can be the same text; React only
				     warns on the repeated key and Svelte throws. -->
				{#each message as item, index (index)}
					<li>{item}</li>
				{/each}
			</ul>
		{:else}
			{message[0]}
		{/if}
	{:else if message}
		{message}
	{/if}
{/snippet}

{#if transition.mounted}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={errorState}
		bind:ref
		refs={[errorRef]}
		{stateAttributesMapping}
		props={{ id, ...elementProps }}
		children={content}
	/>
{/if}
