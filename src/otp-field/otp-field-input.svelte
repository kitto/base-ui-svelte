<!--
	Ported from mui/base-ui packages/react/src/otp-field/input/OTPFieldInput.tsx @ v1.9.0
	Svelte: React's `onChange` is the DOM `input` event. React puts a controlled input's text back
	when a change handler leaves the state alone; here the handler does it.
-->
<script lang="ts">
	import { warn } from '../base/utils/warn.js';
	import { platform } from '../base/utils/platform/index.js';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		useOTPFieldRootContext,
		getOTPFieldInputState,
	} from '../base/react/otp-field/root/OTPFieldRootContext.js';
	import { inputStateAttributesMapping } from '../base/react/otp-field/utils/stateAttributesMapping.js';
	import {
		normalizeOTPValueWithDetails,
		removeOTPCharacter,
		replaceOTPValue,
	} from '../base/react/otp-field/utils/otp.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { OTPFieldInputProps } from './types.js';

	/**
	 * An individual OTP character input.
	 * Renders an `<input>` element.
	 *
	 * Documentation: [Base UI OTP Field](https://base-ui.com/react/components/otp-field)
	 */
	let {
		'aria-label': externalAriaLabel,
		'aria-labelledby': externalAriaLabelledBy,
		render,
		class: className,
		style,
		ref = $bindable(null),
		...elementProps
	}: OTPFieldInputProps = $props();

	const context = useOTPFieldRootContext();

	const listItem = useCompositeListItem(() => ({ guess: true }));
	const index = $derived(listItem.index);
	const inputRef: { current: HTMLInputElement | null } = { current: null };
	const setFocused = useSetFieldFocused(
		() => context.disabled,
		inputRef,
		(next) => context.setFocused(next),
	);
	const direction = useDirection();

	// While an IME composition is active, Safari exposes the in-progress text through `onChange`
	// as an accumulating string (`d`, then `dd`, then `ddd`). Committing those intermediate values
	// would treat them as bulk input and fill too many slots, so the text is only buffered here
	// and committed once on `compositionend`.
	let composingValue = $state<string | null>(null);

	const slotValue = $derived(context.value[index] ?? '');
	const inputState = $derived(getOTPFieldInputState(context.state, slotValue, index));
	const slotAriaLabel = $derived(externalAriaLabel ?? undefined);
	const inheritedLabel = $derived(externalAriaLabelledBy ?? context.inputAriaLabelledBy);
	const ariaLabel = $derived(index === 0 ? undefined : slotAriaLabel);

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (index !== 0 || slotAriaLabel == null || inputRef.current?.labels?.length) {
				return;
			}

			warn(
				'<OTPField.Input> ignores `aria-label` on the first input. Use a `<label>` or `<Field.Label>` to label the OTP field.',
			);
		});
	}

	function getCurrentSlotValue() {
		return context.value[index] ?? '';
	}

	// Svelte: put the text back when the state did not take it, as React's controlled input does.
	function syncInputValue(input: HTMLInputElement) {
		const expected = composingValue ?? getCurrentSlotValue();
		if (input.value !== expected) {
			input.value = expected;
		}
	}

	function commitValue(
		rawValue: string,
		reason: typeof REASONS.inputChange | typeof REASONS.inputPaste,
		event: Event,
	) {
		const { length, validationType, normalizeValue, value } = context;
		const currentSlotValue = getCurrentSlotValue();
		const input = event.currentTarget as HTMLInputElement;
		const [nextDigits, didRejectCharacters] = normalizeOTPValueWithDetails(
			rawValue,
			length,
			validationType,
			normalizeValue,
		);

		if (didRejectCharacters) {
			context.reportValueInvalid(rawValue, createGenericEventDetails(reason, event));
		}

		if (nextDigits === '') {
			// Typed input edits the slot in place: clear it, or restore its character when every
			// typed character was rejected. An empty or fully rejected paste changes nothing.
			if (reason === REASONS.inputChange) {
				if (rawValue === '') {
					context.setValue(
						removeOTPCharacter(value, index),
						createChangeEventDetails(REASONS.inputClear, event),
					);
				} else if (currentSlotValue !== '') {
					input.value = currentSlotValue;
					input.select();
				}
			}
			return;
		}

		const committedValue = context.setValue(
			replaceOTPValue(value, index, nextDigits, length, validationType, normalizeValue),
			createChangeEventDetails(reason, event),
		);

		if (committedValue != null) {
			context.queueFocusInput(Math.min(index + nextDigits.length, length - 1), committedValue);
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		// Browsers deliver real key names (such as `Backspace`) for keydowns inside a composition.
		// The IME owns editing until `compositionend`, so OTP commands must not run on them.
		if (event.defaultPrevented || context.disabled || composingValue != null) {
			return;
		}

		const { length, value, readOnly, focusInput } = context;
		const currentSlotValue = getCurrentSlotValue();
		const firstIndex = 0;
		const lastIndex = Math.max(length - 1, firstIndex);
		const endTargetIndex = Math.min(value.length, lastIndex);
		const hasBoundaryModifier = (event.ctrlKey || event.metaKey) && !event.altKey;
		const isRtl = direction() === 'rtl';
		const previousKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
		const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';

		if (event.key === previousKey) {
			stopEvent(event);
			focusInput(hasBoundaryModifier ? firstIndex : Math.max(firstIndex, index - 1));
			return;
		}

		if (event.key === nextKey) {
			stopEvent(event);
			focusInput(hasBoundaryModifier ? endTargetIndex : Math.min(lastIndex, index + 1));
			return;
		}

		if (event.key === 'Home' || event.key === 'ArrowUp') {
			stopEvent(event);
			focusInput(firstIndex);
			return;
		}

		if (event.key === 'End' || event.key === 'ArrowDown') {
			stopEvent(event);
			focusInput(endTargetIndex);
			return;
		}

		if (readOnly) {
			return;
		}

		function setKeyboardValue(nextValue: string, targetIndex: number) {
			const committedValue = context.setValue(
				nextValue,
				createChangeEventDetails(REASONS.keyboard, event),
			);

			if (committedValue != null) {
				context.queueFocusInput(targetIndex, committedValue);
			}
		}

		if (event.key === 'Backspace' && hasBoundaryModifier) {
			stopEvent(event);
			setKeyboardValue('', firstIndex);
			return;
		}

		if (event.key === 'Delete') {
			stopEvent(event);
			setKeyboardValue(removeOTPCharacter(value, index), index);
			return;
		}

		const input = event.currentTarget as HTMLInputElement;
		const inputValue = input.value;
		const fullSelection = input.selectionStart === 0 && input.selectionEnd === inputValue.length;

		if (event.key.length === 1 && fullSelection && currentSlotValue === event.key) {
			stopEvent(event);
			if (index < length - 1) {
				focusInput(index + 1);
			}
			return;
		}

		if (event.key === 'Backspace') {
			stopEvent(event);
			const targetIndex = Math.max(firstIndex, index - 1);
			const deleteIndex = currentSlotValue === '' ? targetIndex : index;
			setKeyboardValue(removeOTPCharacter(value, deleteIndex), targetIndex);
		}
	}

	function handlePaste(event: ClipboardEvent) {
		if (event.defaultPrevented || context.disabled || context.readOnly) {
			return;
		}

		let rawValue = '';

		try {
			rawValue = event.clipboardData?.getData('text/plain') ?? '';
		} catch {
			if (process.env.NODE_ENV !== 'production') {
				warn('<OTPField.Input> could not read clipboard text during paste handling.');
			}

			return;
		}

		event.preventDefault();
		commitValue(rawValue, REASONS.inputPaste, event);
	}

	const inputProps = $derived(
		mergeProps(
			{
				id: context.getInputId(index),
				value: composingValue ?? slotValue,
				type: context.mask ? 'password' : 'text',
				inputmode: context.inputMode,
				autocomplete: index === 0 ? context.autoComplete : 'off',
				autocorrect: 'off',
				spellcheck: 'false',
				enterkeyhint: index === context.length - 1 ? 'done' : 'next',
				// Only the first slot has a max length to avoid password manager bubbles appearing after
				// later inputs.
				maxlength: index === 0 ? context.length : undefined,
				tabindex: context.activeIndex === index ? 0 : -1,
				disabled: context.disabled,
				form: context.form,
				pattern: context.pattern,
				readonly: context.readOnly,
				required: context.required,
				'aria-labelledby': ariaLabel == null ? inheritedLabel : undefined,
				'aria-invalid': !context.disabled && context.invalid ? true : undefined,
				'aria-label': ariaLabel,
				onmousedown(event: MouseEvent) {
					if (event.defaultPrevented || context.disabled) {
						return;
					}

					event.preventDefault();
					context.focusInput(index);
				},
				onfocus(event: FocusEvent) {
					if (event.defaultPrevented || context.disabled) {
						return;
					}

					setFocused(true);
					context.handleInputFocus(index, event);
				},
				onblur(event: FocusEvent) {
					if (event.defaultPrevented) {
						return;
					}

					// Focus moving to a sibling slot stays inside the root; `handleInputBlur` clears the
					// focused state only when focus leaves the root, so slot-to-slot moves don't churn it.
					context.handleInputBlur(event);
				},
				oncompositionstart() {
					// Some Android keyboards report all text as always-composing, so Android keeps
					// committing through `onChange`.
					if (!platform.os.android) {
						composingValue = getCurrentSlotValue();
					}
				},
				oncompositionend(event: CompositionEvent) {
					if (composingValue == null) {
						return;
					}

					composingValue = null;
					const input = event.currentTarget as HTMLInputElement;

					try {
						if (!context.disabled && !context.readOnly) {
							commitValue(input.value, REASONS.inputChange, event);
						}
					} finally {
						syncInputValue(input);
					}
				},
				oninput(event: Event) {
					const input = event.currentTarget as HTMLInputElement;
					try {
						if (event.defaultPrevented || context.disabled || context.readOnly) {
							return;
						}

						if (composingValue != null) {
							composingValue = input.value;
							return;
						}

						commitValue(input.value, REASONS.inputChange, event);
					} finally {
						syncInputValue(input);
					}
				},
				onkeydown: handleKeyDown,
				onpaste: handlePaste,
			},
			elementProps,
		),
	);
</script>

<RenderElement
	tag="input"
	{render}
	class={className}
	{style}
	state={inputState}
	bind:ref
	refs={[listItem.ref, inputRef]}
	stateAttributesMapping={inputStateAttributesMapping}
	props={inputProps}
/>
