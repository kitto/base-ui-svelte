<!--
	Ported from mui/base-ui packages/react/src/number-field/input/NumberFieldInput.tsx @ v1.9.0
	Svelte: React's `onChange` is the DOM `input` event. React puts a controlled input's text back
	when a change handler leaves the state alone; here the handler does it.
-->
<script lang="ts">
	import { warn } from '../base/utils/warn.js';
	import { formatNumber } from '../base/utils/formatNumber.js';
	import { useNumberFieldRootContext } from '../base/react/number-field/root/NumberFieldRootContext.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import {
		getNumberLocaleDetails,
		isNumeralChar,
		parseNumber,
		ANY_MINUS_RE,
		ANY_PLUS_RE,
		ANY_MINUS_DETECT_RE,
		ANY_PLUS_DETECT_RE,
		FORMAT_CONTROL_DETECT_RE,
	} from '../base/react/number-field/utils/parse.js';
	import { stateAttributesMapping } from '../base/react/number-field/utils/stateAttributesMapping.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../base/react/internals/createBaseUIEventDetails.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		hasNumberFormatRoundingOptions,
		removeFloatingPointErrors,
	} from '../base/react/number-field/utils/validate.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NumberFieldInputProps } from './types.js';

	const NAVIGATE_KEYS = new Set([
		'Backspace',
		'Delete',
		'ArrowLeft',
		'ArrowRight',
		'Tab',
		'Enter',
		'Escape',
	]);

	/**
	 * The native input control in the number field.
	 * Renders an `<input>` element.
	 *
	 * Documentation: [Base UI Number Field](https://base-ui.com/react/components/number-field)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NumberFieldInputProps = $props();

	const context = useNumberFieldRootContext();
	const {
		allowInputSyncRef,
		formatOptionsRef,
		getAllowedNonNumericKeys,
		getStepAmount,
		incrementValue,
		setValue,
		setInputValue,
		inputRef,
		onValueCommitted,
		lastChangedValueRef,
		hasPendingCommitRef,
		valueRef,
	} = context;
	const disabled = $derived(context.state.disabled);
	const readOnly = $derived(context.state.readOnly);
	const value = $derived(context.state.value);
	const inputValue = $derived(context.state.inputValue);

	const { clearErrors } = useFormContext();
	const field = useFieldRootContext();
	const { setTouched, shouldValidateOnChange, validation } = field;
	const labelable = useLabelableContext();

	const setFocused = useSetFieldFocused(() => context.state.disabled, inputRef);

	const blockRevalidationRef = { current: false };
	const pendingCaretRef: { current: number | null } = { current: null };

	useRegisterFieldControl(inputRef, () => ({
		id: context.id,
		value,
		enabled: !disabled,
		name: context.nameProp,
	}));

	// After a paste splices text into the controlled value, the browser would otherwise drop the
	// caret at the end of the new value. Restore it just after the inserted text.
	$effect(() => {
		void context.state;
		if (pendingCaretRef.current != null) {
			const caret = pendingCaretRef.current;
			pendingCaretRef.current = null;
			inputRef.current?.setSelectionRange(caret, caret);
		}
	});

	useValueChanged(
		() => value,
		() => {
			clearErrors(context.name);

			if (blockRevalidationRef.current && !shouldValidateOnChange()) {
				blockRevalidationRef.current = false;
				return;
			}

			validation.change(value);
		},
	);

	function handleBlur(event: FocusEvent) {
		// Svelte: read the root state here, not this part's deriveds, which are inert once a blur
		// fires during unmount.
		const { disabled, readOnly, value, inputValue } = context.state;
		if (event.defaultPrevented || disabled) {
			return;
		}

		setTouched(true);
		setFocused(false);

		if (readOnly) {
			return;
		}

		const hadManualInput = !allowInputSyncRef.current;
		const hadPendingProgrammaticChange = hasPendingCommitRef.current;

		allowInputSyncRef.current = true;

		const locale = context.locale;

		if (inputValue.trim() === '') {
			const clearDetails = createChangeEventDetails(REASONS.inputClear, event);
			setValue(null, clearDetails);
			// Respect a canceled clear, mirroring the non-empty blur path below.
			if (clearDetails.isCanceled) {
				return;
			}
			if (field.validationMode === 'onBlur') {
				validation.commit(null);
			}
			// Don't report a commit when blurring an already-empty field that the user never
			// interacted with: nothing was cleared and no programmatic change is pending.
			if (hadManualInput || hadPendingProgrammaticChange || value !== null) {
				onValueCommitted(null, createGenericEventDetails(REASONS.inputClear, event));
			}
			return;
		}

		const formatOptions = formatOptionsRef.current;
		const parsedValue = parseNumber(inputValue, locale, formatOptions);
		if (parsedValue === null) {
			return;
		}

		// Avoid applying Intl's default precision unless the format opts into rounding.
		const hasRoundingOptions = hasNumberFormatRoundingOptions(formatOptions);

		let committed: number | null;
		if (!hadManualInput && !hasRoundingOptions) {
			// No rounding options and no manual edit: the visible text is purely formatted
			// display, so keep the authoritative numeric value as-is rather than re-parsing the
			// rounded text and discarding precision.
			committed = value;
		} else if (hasRoundingOptions) {
			// Explicit rounding options apply to the committed value, whether typed or external.
			committed = removeFloatingPointErrors(parsedValue, formatOptions);
		} else {
			committed = parsedValue;
		}

		const nextEventDetails = createGenericEventDetails(REASONS.inputBlur, event);
		const shouldUpdateValue = value !== committed;
		const shouldCommit = hadManualInput || shouldUpdateValue || hadPendingProgrammaticChange;

		// Use the stored value after `setValue` clamps it.
		let committedValue = committed;
		if (shouldUpdateValue) {
			const changeDetails = createChangeEventDetails(REASONS.inputBlur, event);
			blockRevalidationRef.current = true;
			setValue(committed, changeDetails);
			if (changeDetails.isCanceled) {
				blockRevalidationRef.current = false;
				return;
			}
			committedValue = lastChangedValueRef.current;
			// If validation normalized back to the current value, `useValueChanged` won't fire to
			// reset the flag, so reset it here or the next external change won't revalidate.
			if (committedValue === value) {
				blockRevalidationRef.current = false;
			}
		}
		if (field.validationMode === 'onBlur') {
			validation.commit(committedValue);
		}
		if (shouldCommit) {
			onValueCommitted(committedValue, nextEventDetails);
		}

		// Normalize only the displayed text
		const canonicalText = formatNumber(committedValue, locale, formatOptions);
		if (context.state.inputValue !== canonicalText) {
			setInputValue(canonicalText);
		}
	}

	function handleInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		try {
			// Workaround for https://github.com/react/react/issues/9023
			if (event.defaultPrevented) {
				return;
			}

			allowInputSyncRef.current = false;
			const targetValue = input.value;

			if (targetValue.trim() === '') {
				setInputValue(targetValue);
				setValue(null, createChangeEventDetails(REASONS.inputClear, event));
				return;
			}

			// Update the input text immediately and only fire onValueChange if the typed value is
			// currently parseable into a number. This preserves good UX for IME
			// composition/partial input while still providing live numeric updates when possible.
			const allowedNonNumericKeys = getAllowedNonNumericKeys();
			const isValidCharacterString = Array.from(targetValue).every(
				(ch) =>
					isNumeralChar(ch) ||
					ANY_MINUS_DETECT_RE.test(ch) ||
					allowedNonNumericKeys.has(ch) ||
					// Bidi/format controls are stripped by `parseNumber`; don't let them reject the string
					// (RTL locales insert them around exponent/currency signs, e.g. scientific notation).
					FORMAT_CONTROL_DETECT_RE.test(ch),
			);

			if (!isValidCharacterString) {
				return;
			}

			const parsedValue = parseNumber(targetValue, context.locale, formatOptionsRef.current);

			setInputValue(targetValue);

			if (parsedValue !== null) {
				setValue(parsedValue, createChangeEventDetails(REASONS.inputChange, event));
			}
		} finally {
			// Svelte: put the text back when the state did not take it, as React's controlled input does.
			const current = context.state.inputValue;
			if (input.value !== current) {
				input.value = current;
			}
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		// Svelte: read the root state here, not this part's deriveds, which are inert once a blur
		// fires during unmount.
		const { disabled, readOnly, inputValue } = context.state;
		if (event.defaultPrevented || readOnly || disabled) {
			return;
		}

		// Snapshot the dirty state without clearing it: navigation/allowed keys (ArrowLeft, Tab,
		// Enter, Escape, …) return early without changing the value, so marking the input synced
		// here would wrongly discard dirty-input authority. Only the value-changing branches below
		// mark it synced.
		const hadManualInput = !allowInputSyncRef.current;

		const allowedNonNumericKeys = getAllowedNonNumericKeys();

		let isAllowedNonNumericKey = allowedNonNumericKeys.has(event.key);

		const locale = context.locale;
		const { decimal, currency, percentSign } = getNumberLocaleDetails(
			locale,
			formatOptionsRef.current,
		);

		const target = event.currentTarget as HTMLInputElement;
		const selectionStart = target.selectionStart;
		const selectionEnd = target.selectionEnd;
		const isAllSelected = selectionStart === 0 && selectionEnd === inputValue.length;

		const selectionContainsIndex = (index: number) =>
			selectionStart != null &&
			selectionEnd != null &&
			index >= selectionStart &&
			index < selectionEnd;

		// Only allow a single sign character: permit it when there is no existing sign of either
		// kind, when all text is selected, or when the selection covers the existing sign so it's
		// being replaced.
		const signGroups = [
			[ANY_MINUS_DETECT_RE, ANY_MINUS_RE],
			[ANY_PLUS_DETECT_RE, ANY_PLUS_RE],
		] as const;
		signGroups.forEach(([detectRe, globalRe]) => {
			if (
				detectRe.test(event.key) &&
				Array.from(allowedNonNumericKeys).some((k) => detectRe.test(k))
			) {
				const existingIndex = inputValue.search(globalRe);
				const isReplacingExisting = existingIndex !== -1 && selectionContainsIndex(existingIndex);
				isAllowedNonNumericKey =
					!(ANY_MINUS_DETECT_RE.test(inputValue) || ANY_PLUS_DETECT_RE.test(inputValue)) ||
					isAllSelected ||
					isReplacingExisting;
			}
		});

		// Only allow one of each symbol.
		[decimal, currency, percentSign].forEach((symbol) => {
			if (event.key === symbol) {
				const symbolIndex = inputValue.indexOf(symbol);
				const isSymbolHighlighted = selectionContainsIndex(symbolIndex);
				isAllowedNonNumericKey = symbolIndex === -1 || isAllSelected || isSymbolHighlighted;
			}
		});

		const isNavigateKey = NAVIGATE_KEYS.has(event.key);
		// Alt+ArrowUp/ArrowDown selects smallStep, so don't treat it as a bypass modifier.
		const isStepKey = event.key === 'ArrowUp' || event.key === 'ArrowDown';

		if (
			// Allow composition events (e.g., pinyin)
			// event.isComposing does not work in Safari:
			// https://bugs.webkit.org/show_bug.cgi?id=165004
			// Svelte: React's `which` falls back to `keyCode` on keydown, so check both.
			event.which === 229 ||
			event.keyCode === 229 ||
			(event.altKey && !isStepKey) ||
			event.ctrlKey ||
			event.metaKey ||
			isAllowedNonNumericKey ||
			isNumeralChar(event.key) ||
			isNavigateKey
		) {
			return;
		}

		// Home/End jump to the corresponding bound, but only when that bound is defined.
		let boundaryValue: number | null = null;
		if (event.key === 'Home' && context.min != null) {
			boundaryValue = context.min;
		} else if (event.key === 'End' && context.max != null) {
			boundaryValue = context.max;
		}

		// Let the browser handle multi-character keys we don't act on (PageUp, Insert, F-keys,
		// Home/End without min/max); invalid single characters are still blocked below.
		if (event.key.length > 1 && !isStepKey && boundaryValue === null) {
			return;
		}

		// Step from the authoritative numeric value unless the input has unsaved manual edits.
		// When the text is already synced, parsing the rounded display would collapse precision,
		// so pass no `currentValue` and let `incrementValue` fall back to the numeric state
		// (mirrors the button path).
		const currentValue = hadManualInput
			? parseNumber(inputValue, locale, formatOptionsRef.current)
			: null;

		const amount = getStepAmount(event);

		// Prevent insertion of text or caret from moving.
		event.preventDefault();
		event.stopPropagation();

		const commitDetails = createGenericEventDetails(REASONS.keyboard, event);

		let changed = false;
		if (isStepKey || boundaryValue !== null) {
			allowInputSyncRef.current = true;
		}
		if (isStepKey) {
			// When stepping from the synced numeric state, refresh the commit ref to the current
			// value so a canceled step can't commit a stale `lastChangedValueRef` left over from an
			// earlier change (mirrors the button path).
			if (!hadManualInput) {
				lastChangedValueRef.current = valueRef.current;
			}

			changed = incrementValue(amount, {
				direction: event.key === 'ArrowUp' ? 1 : -1,
				currentValue,
				event,
				reason: REASONS.keyboard,
			});
		} else if (boundaryValue !== null) {
			changed = setValue(boundaryValue, createChangeEventDetails(REASONS.keyboard, event));
		}

		// `changed` is only true when `setValue` applied the change, which records the stored
		// (clamped/snapped) value, so commit that rather than the pre-validation input.
		if (changed) {
			onValueCommitted(lastChangedValueRef.current, commitDetails);
		}
	}

	function handlePaste(event: ClipboardEvent) {
		// Svelte: read the root state here, not this part's deriveds, which are inert once a blur
		// fires during unmount.
		const { disabled, readOnly, inputValue } = context.state;
		if (event.defaultPrevented || readOnly || disabled) {
			return;
		}

		let pastedData = '';

		try {
			pastedData = event.clipboardData?.getData('text/plain') ?? '';
		} catch {
			/* istanbul ignore else -- `process.env.NODE_ENV` is a build-time constant under test */
			if (process.env.NODE_ENV !== 'production') {
				warn('<NumberField.Input> could not read clipboard text during paste handling.');
			}

			return;
		}

		// Prevent the `input` event from being dispatched.
		event.preventDefault();

		// Insert the pasted text at the caret/selection instead of replacing the entire value,
		// matching native input behavior (e.g. pasting "5" into "123|" yields "1235").
		const input = event.currentTarget as HTMLInputElement;
		const selectionStart = input.selectionStart!;
		const selectionEnd = input.selectionEnd!;
		const nextText =
			inputValue.slice(0, selectionStart) + pastedData + inputValue.slice(selectionEnd);

		const parsedValue = parseNumber(nextText, context.locale, formatOptionsRef.current);

		if (parsedValue !== null) {
			allowInputSyncRef.current = false;
			pendingCaretRef.current = selectionStart + pastedData.length;
			setValue(parsedValue, createChangeEventDetails(REASONS.inputPaste, event));
			setInputValue(nextText);
		}
	}

	const inputProps = $derived(
		mergeProps(
			{
				id: context.id,
				required: context.state.required,
				disabled,
				readonly: readOnly,
				inputmode: context.inputMode,
				value: inputValue,
				type: 'text',
				autocomplete: 'off',
				autocorrect: 'off',
				spellcheck: 'false',
				'aria-roledescription': 'Number field',
				'aria-invalid': !disabled && field.invalid ? true : undefined,
				'aria-labelledby': labelable.labelId,
				onfocus(event: FocusEvent) {
					// Read-only inputs are still focusable; only the value-changing handlers stay gated on it.
					if (event.defaultPrevented || context.state.disabled) {
						return;
					}

					setFocused(true);
				},
				onblur: handleBlur,
				oninput: handleInput,
				onkeydown: handleKeyDown,
				onpaste: handlePaste,
			},
			elementProps,
			(merged: Record<string | symbol, unknown>) => validation.getValidationProps(disabled, merged),
		),
	);
</script>

<RenderElement
	tag="input"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	refs={[inputRef]}
	{stateAttributesMapping}
	props={inputProps}
	{children}
/>
