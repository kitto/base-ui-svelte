<!--
	Ported from mui/base-ui packages/react/src/form/Form.tsx @ v1.9.0
-->
<script lang="ts" generics="V extends Record<string, any> = Record<string, any>">
	import { untrack } from 'svelte';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { createGenericEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		setFormContext,
		type Errors,
		type FormContext,
	} from '../base/react/internals/form-context/FormContext.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { comesBeforeInSameTree } from '../base/react/form/Form.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FormProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		validationMode = 'onSubmit',
		errors: externalErrors,
		onsubmit,
		onFormSubmit,
		actionsRef,
		children,
		...elementProps
	}: FormProps<V> = $props();

	const formRef: FormContext['formRef'] = {
		current: {
			fields: new Map(),
		},
	};
	const elementRef: { current: HTMLFormElement | null } = { current: null };
	let submitted = false;
	const submitCountRef = { current: 0 };

	function focusFirstInvalid() {
		// A field can be invalid without a focusable control (for example a checkbox group whose
		// custom validation failed while every checkbox is unmounted, disabled, or reassociated).
		// Keep submission blocked, but move focus to the first invalid field that has a usable control.
		// Registration order can diverge from DOM order (keyed fields reordered without
		// remounting, portals), so pick the first control by document position. For controls
		// in disconnected trees (e.g. separate shadow roots), where document position is
		// implementation-specific, keep registration order.
		let hasInvalid = false;
		let firstControl: HTMLElement | null = null;
		for (const field of formRef.current.fields.values()) {
			if (field.validityData.state.valid !== false) {
				continue;
			}
			hasInvalid = true;
			const control = field.controlRef.current;
			if (control && (!firstControl || comesBeforeInSameTree(control, firstControl))) {
				firstControl = control;
			}
		}
		if (firstControl) {
			firstControl.focus();
			if (firstControl.tagName === 'INPUT') {
				(firstControl as HTMLInputElement).select();
			}
			return true;
		}
		return hasInvalid;
	}

	let errors = $state.raw<Errors | undefined>(untrack(() => externalErrors));

	useValueChanged(
		() => externalErrors,
		() => {
			errors = externalErrors;
		},
	);

	$effect(() => {
		void errors;
		if (!submitted) {
			return;
		}

		submitted = false;
		untrack(focusFirstInvalid);
	});

	// `useImperativeHandle(actionsRef, …)`, which also clears the ref on unmount.
	$effect.pre(() => {
		const ref = actionsRef;
		if (!ref) {
			return undefined;
		}
		const actions = {
			validate(fieldName?: string) {
				if (fieldName) {
					Array.from(formRef.current.fields.values())
						.find((field) => field.name === fieldName)
						?.validate();
				} else {
					formRef.current.fields.forEach((field) => {
						field.validate();
					});
				}
			},
		};
		ref.current = actions;
		return () => {
			// A keyed replacement with an outro installs its actions before this cleanup runs.
			if (ref.current === actions) {
				ref.current = null;
			}
		};
	});

	function handleSubmit(event: SubmitEvent & { currentTarget: EventTarget & HTMLFormElement }) {
		submitCountRef.current += 1;

		// Async validation isn't supported to stop the submit event.
		formRef.current.fields.forEach((field) => {
			field.validate();
		});

		if (focusFirstInvalid()) {
			event.preventDefault();
			return;
		}

		submitted = true;
		onsubmit?.(event);

		if (onFormSubmit) {
			event.preventDefault();

			const formValues = {} as V;
			formRef.current.fields.forEach((field) => {
				if (field.name) {
					(formValues as Record<string, unknown>)[field.name] = field.getValue();
				}
			});

			onFormSubmit(formValues, createGenericEventDetails(REASONS.none, event));
		}
	}

	function clearErrors(name: string | undefined) {
		if (!name) {
			return;
		}
		const previousErrors = untrack(() => errors);
		if (!previousErrors || !Object.hasOwn(previousErrors, name)) {
			return;
		}
		const nextErrors = { ...previousErrors };
		delete nextErrors[name];
		errors = nextErrors;
	}

	setFormContext({
		elementRef,
		formRef,
		get validationMode() {
			return validationMode;
		},
		get errors() {
			return errors ?? (EMPTY_OBJECT as Errors);
		},
		clearErrors,
		submitCountRef,
	});
</script>

<RenderElement
	tag="form"
	{render}
	class={className}
	{style}
	state={{}}
	bind:ref
	refs={[elementRef]}
	props={{ novalidate: true, onsubmit: handleSubmit, ...elementProps }}
	{children}
/>
