<!--
	Ported from mui/base-ui packages/react/src/slider/root/SliderRoot.tsx @ v1.9.0
-->
<script lang="ts" module>
	import { areArraysEqual } from '../base/utils/areArraysEqual.js';

	function areValuesEqual(
		newValue: number | readonly number[],
		oldValue: number | readonly number[],
	) {
		return (
			newValue === oldValue ||
			(Array.isArray(newValue) && Array.isArray(oldValue) && areArraysEqual(newValue, oldValue))
		);
	}
</script>

<script lang="ts" generics="Value extends number | readonly number[]">
	import { ownerDocument } from '../base/utils/owner.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { warn } from '../base/utils/warn.js';
	import { clamp } from '../base/utils/clamp.js';
	import { activeElement, contains } from '../base/react/floating-ui-react/utils.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../base/react/internals/createBaseUIEventDetails.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import CompositeList, {
		type CompositeMetadata,
	} from '../base/react/internals/composite/list/CompositeList.svelte';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import {
		resolveAriaLabelledBy,
		getDefaultLabelId,
	} from '../base/react/utils/resolveAriaLabelledBy.js';
	import { asc } from '../base/react/slider/utils/asc.js';
	import { getSliderValue } from '../base/react/slider/utils/getSliderValue.js';
	import { validateMinimumDistance } from '../base/react/slider/utils/validateMinimumDistance.js';
	import { sliderStateAttributesMapping } from '../base/react/slider/root/stateAttributesMapping.js';
	import { setSliderRootContext } from '../base/react/slider/root/SliderRootContext.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		SliderRootChangeEventDetails,
		SliderRootChangeEventReason,
		SliderRootCommitEventDetails,
		SliderRootProps,
		SliderRootState,
		SliderThumbMetadata,
	} from './types.js';

	/**
	 * Groups all parts of the slider.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
	 */
	let {
		'aria-labelledby': ariaLabelledByProp,
		class: className,
		defaultValue,
		disabled: disabledProp = false,
		id: idProp,
		format,
		largeStep = 10,
		locale,
		render,
		max = 100,
		min = 0,
		minStepsBetweenValues = 0,
		form,
		name: nameProp,
		onValueChange: onValueChangeProp,
		onValueCommitted: onValueCommittedProp,
		orientation = 'horizontal',
		step = 1,
		thumbCollisionBehavior = 'push',
		thumbAlignment = 'center',
		value: valueProp = $bindable(),
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SliderRootProps<Value> = $props();

	const uid = $props.id();

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));
	const defaultLabelId = $derived(getDefaultLabelId(id));

	function onValueChange(value: number | number[], eventDetails: SliderRootChangeEventDetails) {
		(
			onValueChangeProp as
				| ((value: number | number[], eventDetails: SliderRootChangeEventDetails) => void)
				| undefined
		)?.(value, eventDetails);
	}

	function onValueCommitted(
		value: number | readonly number[],
		eventDetails: SliderRootCommitEventDetails,
	) {
		(
			onValueCommittedProp as
				| ((value: number | readonly number[], eventDetails: SliderRootCommitEventDetails) => void)
				| undefined
		)?.(value, eventDetails);
	}

	const { clearErrors } = useFormContext();
	const field = useFieldRootContext();
	const { setTouched, setDirty, validation } = field;
	const labelable = useLabelableContext();
	let labelId = $state<string | undefined>();

	const ariaLabelledby = $derived(
		ariaLabelledByProp ?? resolveAriaLabelledBy(labelable.labelId, labelId),
	);
	const disabled = $derived(Boolean(field.disabled || disabledProp));
	const name = $derived(field.name ?? nameProp);

	// The internal value is potentially unsorted, e.g. to support frozen arrays
	// https://github.com/mui/material-ui/pull/28472
	const valueState = useControlled<number | readonly number[]>({
		controlled: () => valueProp,
		default: () => defaultValue ?? min,
		name: 'Slider',
		state: 'value',
	});
	const valueUnwrapped = $derived(valueState.value);

	const sliderRef: { current: HTMLElement | null } = { current: null };
	const controlRef: { current: HTMLElement | null } = { current: null };
	const thumbRefs: { current: (HTMLElement | null)[] } = { current: [] };
	// The px distance between the pointer and the center of a pressed thumb.
	const pressedThumbCenterOffsetRef: { current: number | null } = { current: null };
	// The index of the pressed thumb, or the closest thumb if the `Control` was pressed.
	// This is updated on pointerdown, which is sooner than the `active/activeIndex`
	// state which is updated later when the nested `input` receives focus.
	const pressedThumbIndexRef = { current: -1 };
	// The values when the current drag interaction started.
	const pressedValuesRef: { current: readonly number[] | null } = { current: null };
	const lastChangeReasonRef: { current: SliderRootChangeEventReason } = {
		current: REASONS.none,
	};

	// We can't use the :active browser pseudo-classes.
	// - The active state isn't triggered when clicking on the rail.
	// - The active state isn't transferred when inversing a range slider.
	let active = $state(-1);
	let lastUsedThumbIndex = $state(-1);
	let dragging = $state(false);
	let thumbMap = $state.raw(new Map<Node, CompositeMetadata<SliderThumbMetadata>>());
	let indicatorPosition = $state.raw<(number | undefined)[]>([undefined, undefined]);

	function setActive(value: number) {
		active = value;

		if (value !== -1) {
			lastUsedThumbIndex = value;
		}
	}

	function registerFieldControlRef(element: HTMLElement | null) {
		if (element) {
			controlRef.current = element;
		}
	}

	const range = $derived(Array.isArray(valueUnwrapped));

	const values: readonly number[] = $derived.by(() => {
		if (!Array.isArray(valueUnwrapped)) {
			return [clamp(valueUnwrapped as number, min, max)];
		}
		return valueUnwrapped.map((value) => clamp(value, min, max)).sort(asc);
	});

	const fieldValue = $derived(range ? values : values[0]);

	useRegisterFieldControl(validation.inputRef, () => ({
		id,
		value: fieldValue,
		enabled: !disabled,
		name: nameProp,
	}));

	useValueChanged(
		() => fieldValue,
		() => {
			clearErrors(name);

			validation.change(fieldValue);

			const initialValue = field.validityData.initialValue as
				| number
				| readonly number[]
				| undefined;
			let isDirty: boolean;
			if (Array.isArray(fieldValue) && Array.isArray(initialValue)) {
				isDirty = !areArraysEqual(fieldValue, initialValue);
			} else {
				isDirty = fieldValue !== initialValue;
			}
			setDirty(isDirty);
		},
	);

	function setValue(newValue: number | number[], details: SliderRootChangeEventDetails) {
		if (Number.isNaN(newValue) || areValuesEqual(newValue, valueUnwrapped)) {
			return false;
		}

		// Redefine target to allow name and value to be read.
		// This allows seamless integration with the most popular form libraries.
		// https://github.com/mui/material-ui/issues/13485#issuecomment-676048492
		// Clone the event to not override `target` of the original event.
		const nativeEvent = details.event;
		const EventConstructor = nativeEvent.constructor as typeof Event;
		const clonedEvent = new EventConstructor(nativeEvent.type, nativeEvent);

		Object.defineProperty(clonedEvent, 'target', {
			writable: true,
			value: { value: newValue, name },
		});

		details.event = clonedEvent;

		onValueChange(newValue, details);

		if (details.isCanceled) {
			return false;
		}

		lastChangeReasonRef.current = details.reason;

		valueState.setValue(newValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled slider writes the new value
		// back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = newValue as Value;
		}

		return true;
	}

	function handleInputChange(valueInput: number, index: number, event: KeyboardEvent | Event) {
		const newValue = getSliderValue(valueInput, index, min, max, range, values);

		if (validateMinimumDistance(newValue, step, minStepsBetweenValues)) {
			const reason = 'key' in event ? REASONS.keyboard : REASONS.inputChange;
			const applied = setValue(
				newValue,
				createChangeEventDetails(reason, event, undefined, {
					activeThumbIndex: index,
				}),
			);
			setTouched(true);

			if (applied) {
				onValueCommitted(newValue, createGenericEventDetails(reason, event));
			}
		}
	}

	if (process.env.NODE_ENV !== 'production') {
		$effect.pre(() => {
			if (min >= max) {
				warn('Slider `max` must be greater than `min`.');
			}
		});
	}

	useIsoLayoutEffect(
		() => {
			if (!disabled) {
				return;
			}

			const activeEl = activeElement(ownerDocument(sliderRef.current));
			if (contains(sliderRef.current, activeEl)) {
				// This is necessary because Firefox and Safari will keep focus
				// on a disabled element:
				// https://codesandbox.io/p/sandbox/mui-pr-22247-forked-h151h?file=/src/App.js
				(activeEl as HTMLElement).blur();
			}

			if (active !== -1) {
				setActive(-1);
			}
		},
		() => [active, disabled],
	);

	const rootState: SliderRootState = $derived({
		...field.state,
		activeThumbIndex: active,
		disabled,
		dragging,
		orientation,
		max,
		min,
		minStepsBetweenValues,
		step,
		values,
	});

	setSliderRootContext({
		get active() {
			return active;
		},
		controlRef,
		get disabled() {
			return disabled;
		},
		get dragging() {
			return dragging;
		},
		validation,
		get format() {
			return format;
		},
		handleInputChange,
		get indicatorPosition() {
			return indicatorPosition;
		},
		get inset() {
			return thumbAlignment !== 'center';
		},
		get isArrayValue() {
			return range;
		},
		get labelId() {
			return ariaLabelledby;
		},
		get rootLabelId() {
			return defaultLabelId;
		},
		get largeStep() {
			return largeStep;
		},
		get lastUsedThumbIndex() {
			return lastUsedThumbIndex;
		},
		lastChangeReasonRef,
		get form() {
			return form;
		},
		get locale() {
			return locale;
		},
		get max() {
			return max;
		},
		get min() {
			return min;
		},
		get minStepsBetweenValues() {
			return minStepsBetweenValues;
		},
		get name() {
			return name;
		},
		onValueCommitted,
		get orientation() {
			return orientation;
		},
		pressedThumbCenterOffsetRef,
		pressedThumbIndexRef,
		pressedValuesRef,
		registerFieldControlRef,
		get renderBeforeHydration() {
			return thumbAlignment === 'edge';
		},
		setActive,
		setDragging(next: boolean) {
			dragging = next;
		},
		setIndicatorPosition(update) {
			indicatorPosition = update(indicatorPosition);
		},
		setLabelId(next) {
			labelId = typeof next === 'function' ? next(labelId) : next;
		},
		setValue,
		get state() {
			return rootState;
		},
		get step() {
			return step;
		},
		get thumbCollisionBehavior() {
			return thumbCollisionBehavior;
		},
		get thumbMap() {
			return thumbMap;
		},
		thumbRefs,
		get values() {
			return values;
		},
	});

	const rootProps = $derived(
		mergeProps(
			{
				'aria-labelledby': ariaLabelledby,
				id,
				role: 'group',
			},
			elementProps,
			(props) => validation.getValidationProps(disabled, props as Record<string, unknown>),
		),
	);

	function handleMapChange(map: Map<Element, CompositeMetadata<SliderThumbMetadata>>) {
		thumbMap = map;
	}
</script>

<CompositeList elementsRef={thumbRefs} onMapChange={handleMapChange}>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		refs={[sliderRef]}
		stateAttributesMapping={sliderStateAttributesMapping}
		props={rootProps}
		{children}
	/>
</CompositeList>
