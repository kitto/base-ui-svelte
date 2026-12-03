<!--
	Ported from mui/base-ui packages/react/src/number-field/root/NumberFieldRoot.tsx @ v1.9.0
	Svelte: React's re-render after every `setValue` (`useForcedRerendering`) re-runs the effect that
	syncs the formatted text. Here that effect tracks a version counter `setValue` bumps.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useValueAsRef } from '../base/utils/useValueAsRef.svelte.js';
	import { visuallyHidden, visuallyHiddenInput } from '../base/utils/visuallyHidden.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { platform } from '../base/utils/platform/index.js';
	import { formatNumber } from '../base/utils/formatNumber.js';
	import { activeElement } from '../base/utils/shadowDom.js';
	import {
		setNumberFieldRootContext,
		type InputMode,
	} from '../base/react/number-field/root/NumberFieldRootContext.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { stateAttributesMapping } from '../base/react/number-field/utils/stateAttributesMapping.js';
	import {
		getFormatParts,
		getNumberLocaleDetails,
		PERMILLE,
		PERCENTAGES,
		SPACE_SEPARATOR_RE,
		BASE_NON_NUMERIC_SYMBOLS,
		MINUS_SIGNS_WITH_ASCII,
		PLUS_SIGNS_WITH_ASCII,
	} from '../base/react/number-field/utils/parse.js';
	import { toValidatedNumber } from '../base/react/number-field/utils/validate.js';
	import type {
		EventWithOptionalKeyState,
		IncrementValueParameters,
	} from '../base/react/number-field/utils/types.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		NumberFieldRootChangeEventDetails,
		NumberFieldRootCommitEventDetails,
		NumberFieldRootProps,
		NumberFieldRootState,
	} from './types.js';

	/**
	 * Groups all parts of the number field and manages its state.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Number Field](https://base-ui.com/react/components/number-field)
	 */
	let {
		id: idProp,
		min,
		max,
		smallStep = 0.1,
		step: stepProp = 1,
		largeStep = 10,
		required = false,
		disabled: disabledProp = false,
		readOnly = false,
		form,
		name: nameProp,
		defaultValue = null,
		value: valueProp = $bindable(),
		onValueChange: onValueChangeProp,
		onValueCommitted: onValueCommittedProp,
		allowWheelScrub = false,
		snapOnStep = false,
		allowOutOfRange = false,
		format,
		locale,
		render,
		class: className,
		inputRef: inputRefProp = $bindable(),
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NumberFieldRootProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setDirty, setFilled, validation } = field;
	const { clearErrors } = useFormContext();

	const disabled = $derived(Boolean(field.disabled || disabledProp));
	const name = $derived(field.name ?? nameProp);
	const step = $derived(stepProp === 'any' ? 1 : stepProp);

	let isScrubbing = $state(false);

	const minWithDefault = $derived(min ?? Number.MIN_SAFE_INTEGER);
	const maxWithDefault = $derived(max ?? Number.MAX_SAFE_INTEGER);
	const minWithZeroDefault = $derived(min ?? 0);
	const formatStyle = $derived(format?.style);

	const inputRef: { current: HTMLInputElement | null } = { current: null };

	const id = useLabelableId(() => ({ id: idProp }), uid);

	const valueState = useControlled<number | null>({
		controlled: () => valueProp,
		default: () => defaultValue ?? null,
		name: 'NumberField',
		state: 'value',
	});
	const value = $derived(valueState.value);

	const valueRef = useValueAsRef(() => value);

	useIsoLayoutEffect(
		() => {
			setFilled(value !== null);
		},
		() => [setFilled, value],
	);

	// Svelte: stands in for React's `useForcedRerendering`.
	let renderVersion = $state(0);

	const formatOptionsRef = useValueAsRef(() => format);

	const hasPendingCommitRef = { current: false };

	function onValueCommitted(
		nextValue: number | null,
		eventDetails: NumberFieldRootCommitEventDetails,
	) {
		hasPendingCommitRef.current = false;
		onValueCommittedProp?.(nextValue, eventDetails);
	}

	const allowInputSyncRef: { current: boolean | null } = { current: true };
	const lastChangedValueRef: { current: number | null } = { current: null };

	let inputValue = $state(untrack(() => formatNumber(value, locale, format)));
	let inputMode = $state<InputMode>('numeric');

	function getAllowedNonNumericKeys() {
		const parts = getFormatParts(locale, format);

		const keys = new Set<string>(BASE_NON_NUMERIC_SYMBOLS);
		const addAll = (chars: readonly string[]) => chars.forEach((char) => keys.add(char));

		// Integer formats omit the decimal from `parts`, so fall back to the locale's separator in that
		// case; it must stay typeable regardless of whether the format renders a fraction.
		const decimal =
			parts.find((part) => part.type === 'decimal')?.value ??
			getNumberLocaleDetails(locale, format).decimal;
		keys.add(decimal);

		// Allow every non-digit character the formatter renders — separators, currency symbols, units
		// (e.g. `km/h`, `°C`), exponent separators, and locale literals — decomposed per character
		// because the input validates the typed string one character at a time. `compact` suffixes
		// (e.g. `K`/`M`) are excluded because `parseNumber` can't reverse them.
		parts.forEach((part) => {
			if (
				part.type === 'integer' ||
				part.type === 'fraction' ||
				part.type === 'exponentInteger' ||
				part.type === 'compact'
			) {
				return;
			}
			addAll(Array.from(part.value));
			if (SPACE_SEPARATOR_RE.test(part.value)) {
				keys.add(' ');
			}
		});

		const allowPercentSymbols =
			formatStyle === 'percent' || (formatStyle === 'unit' && format?.unit === 'percent');
		const allowPermilleSymbols =
			formatStyle === 'percent' || (formatStyle === 'unit' && format?.unit === 'permille');

		// Tolerate percent/permille variants the formatter doesn't emit but users may type or paste.
		if (allowPercentSymbols) {
			addAll(PERCENTAGES);
		}
		if (allowPermilleSymbols) {
			addAll(PERMILLE);
		}

		// Allow plus sign in all cases; minus sign when negatives are valid, or when out-of-range
		// entry is allowed so native underflow validation can be triggered from the keyboard.
		addAll(PLUS_SIGNS_WITH_ASCII);
		if (minWithDefault < 0 || allowOutOfRange) {
			addAll(MINUS_SIGNS_WITH_ASCII);
		}

		return keys;
	}

	function getStepAmount(event?: EventWithOptionalKeyState) {
		if (event?.altKey) {
			return smallStep;
		}
		if (event?.shiftKey) {
			return largeStep;
		}
		return step;
	}

	function setValue(
		unvalidatedValue: number | null,
		details: NumberFieldRootChangeEventDetails,
	): boolean {
		const eventWithOptionalKeyState = details.event as EventWithOptionalKeyState;
		const dir = details.direction;

		// Direct text entry (typing, pasting, clearing, autofill) behaves natively; step-based
		// interactions (keyboard arrows, buttons, wheel, scrub) do not. All direct-entry reasons
		// (`input-change`, `input-clear`, `input-blur`, `input-paste`) share the `input-` prefix.
		const isInputReason = details.reason.startsWith('input-') || details.reason === REASONS.none;

		// Only allow out-of-range values for direct text entry. Step-based interactions still clamp.
		const shouldClampValue = !allowOutOfRange || !isInputReason;

		const validatedValue = toValidatedNumber(
			unvalidatedValue,
			dir ? getStepAmount(eventWithOptionalKeyState) * dir : undefined,
			minWithDefault,
			maxWithDefault,
			minWithZeroDefault,
			formatOptionsRef.current,
			snapOnStep,
			eventWithOptionalKeyState?.altKey ?? false,
			shouldClampValue,
		);

		// Notify about a change even when the numeric value is unchanged for input reasons: the
		// typed text may clamp/snap to the current value, or differ while validation normalizes
		// it back to the existing value.
		const shouldFireChange =
			validatedValue !== value ||
			(isInputReason && (unvalidatedValue !== value || allowInputSyncRef.current === false));

		if (shouldFireChange) {
			onValueChangeProp?.(validatedValue, details);

			if (details.isCanceled) {
				// Report a vetoed change as not applied, so callers don't commit a value never stored.
				return false;
			}

			valueState.setValue(validatedValue);
			// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled field writes the new
			// value back to the parent's binding.
			if (valueProp !== undefined) {
				valueProp = validatedValue;
			}
			// Svelte: the mirror updates in an effect, so keep it current for handlers that run
			// before the next flush.
			valueRef.current = validatedValue;
			setDirty(validatedValue !== field.validityData.initialValue);
			hasPendingCommitRef.current = true;
		}

		lastChangedValueRef.current = validatedValue;

		// Keep the visible input in sync immediately when programmatic changes occur
		// (increment/decrement, wheel, etc). During direct typing we don't want
		// to overwrite the user-provided text until blur, so we gate on
		// `allowInputSyncRef`.
		if (allowInputSyncRef.current) {
			inputValue = formatNumber(validatedValue, locale, format);
		}

		// Formatting can change even if the numeric value hasn't, so ensure a re-render when needed.
		untrack(() => {
			renderVersion += 1;
		});

		return shouldFireChange;
	}

	function incrementValue(
		amount: number,
		{ direction, currentValue, event, reason }: IncrementValueParameters,
	) {
		const prevValue = currentValue == null ? valueRef.current : currentValue;
		const nativeEvent = event as MouseEvent | KeyboardEvent | WheelEvent | undefined;

		if (typeof prevValue !== 'number') {
			// Seed an empty field with 0; `setValue` clamps it to the in-range value nearest 0
			// (e.g. `max` for a negative range). No `direction`: the seed isn't a step, so it must
			// not be directionally snapped.
			return setValue(0, createChangeEventDetails(reason, nativeEvent));
		}

		return setValue(
			prevValue + amount * direction,
			createChangeEventDetails(reason, nativeEvent, undefined, {
				direction,
			}),
		);
	}

	// We need to update the input value when the external `value` prop changes. This ends up acting
	// as a single source of truth to update the input value, bypassing the need to manually set it in
	// each event handler. It runs even if the parsed value hasn't changed, since the value still can
	// be formatted differently.
	$effect.pre(function syncFormattedInputValueOnValueChange() {
		void renderVersion;
		const nextInputValue = formatNumber(value, locale, format);
		const currentInputValue = inputValue;

		untrack(() => {
			// This ensures the value is only updated on blur rather than every keystroke, but still
			// allows the input value to be updated when the value is changed externally.
			if (!allowInputSyncRef.current) {
				return;
			}

			if (nextInputValue !== currentInputValue) {
				inputValue = nextInputValue;
			}
		});
	});

	useIsoLayoutEffect(
		function setDynamicInputModeForIOS() {
			if (!platform.os.ios) {
				return;
			}

			// iOS numeric software keyboard doesn't have a minus key, so we need to use the default
			// keyboard to let the user input a negative number.
			let computedInputMode: InputMode = 'text';

			if (minWithDefault >= 0) {
				// iOS numeric software keyboard doesn't have a decimal key for "numeric" input mode, but
				// this is better than the "text" input if possible to use.
				computedInputMode = 'decimal';
			}

			inputMode = computedInputMode;
		},
		() => [minWithDefault],
	);

	// Programmatic focus leaves the caret at the start (Chrome/Firefox) or selects the whole value
	// (Safari). Store the caret at the end before focusing: every engine restores the stored
	// selection on `focus()`, and a selection the consumer sets in `onfocus` still wins. Keyboard
	// and pointer focus keep the browser's native selection behavior.
	function focusInput() {
		const input = inputRef.current;
		if (!input) {
			return;
		}
		const length = input.value.length;
		input.setSelectionRange(length, length);
		input.focus();
	}

	// Attach a native (non-passive) `wheel` listener to the input to prevent page scrolling.
	$effect(function registerElementWheelListener() {
		const element = inputRef.current;
		if (disabled || readOnly || !allowWheelScrub || !element) {
			return undefined;
		}

		function handleWheel(event: WheelEvent) {
			if (
				// Allow pinch-zooming.
				event.ctrlKey ||
				activeElement(ownerDocument(inputRef.current)) !== inputRef.current
			) {
				return;
			}

			// Some browsers deliver shift + wheel on the horizontal axis, so there the horizontal
			// delta is the intended vertical one. Touchpads emit sub-pixel noise on the cross axis,
			// so compare the axes rather than requiring an exact zero.
			const isHorizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
			const delta = event.shiftKey && isHorizontal ? event.deltaX : event.deltaY;

			// Ignore horizontal gestures so the page can scroll instead of scrubbing. Shift is exempt:
			// its gesture is horizontal wherever the browser swaps the axis.
			if (delta === 0 || (!event.shiftKey && isHorizontal)) {
				return;
			}

			// Prevent the default behavior to avoid scrolling the page.
			event.preventDefault();
			allowInputSyncRef.current = true;

			const amount = getStepAmount(event);

			// Each wheel turn is a discrete, final change, so commit it immediately like keyboard
			// steps (gated on an actual change so boundary no-ops don't commit).
			const changed = incrementValue(amount, {
				direction: delta > 0 ? -1 : 1,
				event,
				reason: REASONS.wheel,
			});
			if (changed) {
				onValueCommitted(
					lastChangedValueRef.current,
					createGenericEventDetails(REASONS.wheel, event),
				);
			}
		}

		return addEventListener(element, 'wheel', handleWheel);
	});

	const rootState: NumberFieldRootState = $derived({
		...field.state,
		disabled,
		readOnly,
		required,
		value,
		inputValue,
		scrubbing: isScrubbing,
	});

	setNumberFieldRootContext({
		inputRef,
		focusInput,
		get minWithDefault() {
			return minWithDefault;
		},
		get maxWithDefault() {
			return maxWithDefault;
		},
		get id() {
			return id();
		},
		setValue,
		incrementValue,
		getStepAmount,
		allowInputSyncRef,
		formatOptionsRef,
		valueRef,
		lastChangedValueRef,
		hasPendingCommitRef,
		get name() {
			return name;
		},
		get nameProp() {
			return nameProp;
		},
		get inputMode() {
			return inputMode;
		},
		getAllowedNonNumericKeys,
		get min() {
			return min;
		},
		get max() {
			return max;
		},
		setInputValue(next: string) {
			inputValue = next;
		},
		get locale() {
			return locale;
		},
		setIsScrubbing(next: boolean) {
			isScrubbing = next;
		},
		get state() {
			return rootState;
		},
		onValueCommitted,
	});

	const hiddenInputProps = $derived(
		validation.getValidationProps(disabled, {
			onfocus() {
				focusInput();
			},
			// Svelte: React's `onChange` on an input is the DOM `input` event.
			oninput(event: Event) {
				if (event.defaultPrevented || disabled || readOnly) {
					return;
				}

				// Handle browser autofill.
				const nextValue = (event.currentTarget as HTMLInputElement).valueAsNumber;
				const parsedValue = Number.isNaN(nextValue) ? null : nextValue;
				const details = createChangeEventDetails(REASONS.none, event);

				// `setValue` updates the dirty flag from the stored (clamped) value, so validate with
				// that same value rather than the raw autofilled one.
				setValue(parsedValue, details);
				clearErrors(name);
				validation.change(lastChangedValueRef.current ?? parsedValue);

				// Svelte: React writes a controlled input's value back after a change it did not apply
				// (canceled or clamped to the stored value). Svelte only writes `value` when it changes.
				const input = event.currentTarget as HTMLInputElement;
				const storedValue = value == null ? '' : String(value);
				if (input.value !== storedValue) {
					input.value = storedValue;
				}
			},
		}),
	);

	function attachHiddenInput(node: HTMLInputElement) {
		validation.inputRef.current = node;
		return () => {
			if (validation.inputRef.current === node) {
				validation.inputRef.current = null;
			}
		};
	}

	// Svelte: React also writes a controlled input's `value` attribute. Native step validation
	// counts steps from it when there is no `min`, so the hidden input keeps it in sync too.
	function syncValueAttribute(node: HTMLInputElement) {
		node.setAttribute('value', value == null ? '' : String(value));
	}

	const rootProps = $derived(mergeProps(elementProps));
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	{stateAttributesMapping}
	props={rootProps}
	children={content}
/>
<input
	{...hiddenInputProps}
	bind:this={inputRefProp}
	{@attach attachHiddenInput}
	{@attach syncValueAttribute}
	type="number"
	{form}
	{name}
	value={value ?? ''}
	{min}
	{max}
	step={stepProp}
	{disabled}
	readonly={readOnly}
	{required}
	aria-hidden="true"
	tabindex={-1}
	style={styleToString(name ? visuallyHiddenInput : visuallyHidden)}
/>
