<!--
	Ported from mui/base-ui packages/react/src/slider/thumb/SliderThumb.tsx @ v1.9.0
	Svelte: React's `useIsHydrating` has no counterpart; the thumb treats the render before mount as
	hydrating, as `PrehydrationScript` does.
-->
<script lang="ts" module>
	import { clamp } from '../base/utils/clamp.js';
	import { formatNumber } from '../base/utils/formatNumber.js';
	import { getDecimalPrecision } from '../base/react/slider/utils/roundValueToStep.js';
	import {
		COMPOSITE_KEYS,
		PAGE_UP,
		PAGE_DOWN,
	} from '../base/react/internals/composite/composite.js';

	const ALL_KEYS = new Set([...COMPOSITE_KEYS, PAGE_UP, PAGE_DOWN]);

	function getDefaultAriaValueText(
		values: readonly number[],
		index: number,
		format: Intl.NumberFormatOptions | undefined,
		locale: Intl.LocalesArgument | undefined,
	): string | undefined {
		if (index < 0) {
			return undefined;
		}

		if (values.length === 2) {
			return `${formatNumber(values[index], locale, format)} ${index === 0 ? 'start' : 'end'} range`;
		}

		return format ? formatNumber(values[index], locale, format) : undefined;
	}

	function getNewValue(
		thumbValue: number,
		increment: number,
		direction: number,
		min: number,
		max: number,
	): number {
		const value = thumbValue + increment * direction;
		const roundedValue = Number(
			value.toFixed(
				Math.max(
					getDecimalPrecision(thumbValue),
					getDecimalPrecision(increment),
					getDecimalPrecision(min),
				),
			),
		);
		return clamp(roundedValue, min, max);
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { visuallyHidden } from '../base/utils/visuallyHidden.js';
	import { ownerWindow } from '../base/utils/owner.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { valueToPercent } from '../base/react/utils/valueToPercent.js';
	import {
		ARROW_DOWN,
		ARROW_UP,
		ARROW_RIGHT,
		ARROW_LEFT,
		HOME,
		END,
	} from '../base/react/internals/composite/composite.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import PrehydrationScript from '../base/react/internals/PrehydrationScript.svelte';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { contains, matchesFocusVisible } from '../base/react/floating-ui-react/utils.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { getMidpoint } from '../base/react/slider/utils/getMidpoint.js';
	import { getSliderValue } from '../base/react/slider/utils/getSliderValue.js';
	import { roundValueToStep } from '../base/react/slider/utils/roundValueToStep.js';
	import { useSliderRootContext } from '../base/react/slider/root/SliderRootContext.js';
	import { sliderStateAttributesMapping } from '../base/react/slider/root/stateAttributesMapping.js';
	import { script as prehydrationScript } from '../base/react/slider/thumb/prehydrationScript.js';
	import * as SliderThumbDataAttributes from '../base/react/slider/thumb/SliderThumbDataAttributes.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SliderThumbProps } from './types.js';

	/**
	 * The draggable part of the slider at the tip of the indicator.
	 * Renders a `<div>` element and a nested `<input type="range">`.
	 *
	 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
	 */
	let {
		render,
		children,
		class: className,
		'aria-describedby': ariaDescribedByProp,
		'aria-label': ariaLabelProp,
		'aria-labelledby': ariaLabelledByProp,
		'aria-valuetext': ariaValueTextProp,
		disabled: disabledProp = false,
		getAriaLabel: getAriaLabelProp,
		getAriaValueText: getAriaValueTextProp,
		id: idProp,
		index: indexProp,
		inputRef: inputRefProp = $bindable(),
		onblur: onBlurProp,
		onfocus: onFocusProp,
		onkeydown: onKeyDownProp,
		tabindex: tabIndexProp,
		style,
		ref = $bindable(null),
		...elementProps
	}: SliderThumbProps = $props();

	const uid = $props.id();

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const context = useSliderRootContext();
	const { controlRef, pressedThumbCenterOffsetRef, pressedThumbIndexRef, thumbRefs, validation } =
		context;

	const direction = useDirection();

	const disabled = $derived(disabledProp || context.disabled);
	const sliderValues = $derived(context.values);
	const range = $derived(sliderValues.length > 1);
	const vertical = $derived(context.orientation === 'vertical');
	const rtl = $derived(direction() === 'rtl');

	const field = useFieldRootContext();

	const thumbRef: { current: HTMLElement | null } = { current: null };
	const inputRef: { current: HTMLInputElement | null } = { current: null };
	const setFocused = useSetFieldFocused(() => disabled, inputRef);
	const restoringFocusVisibleRef = { current: false };

	// Attached to the `input` (not the thumb wrapper) so `event.currentTarget` is the
	// input, matching `onkeydown`. The synthetic blur/focus dispatched while restoring
	// `:focus-visible` is internal and must not be forwarded to the user's handlers.
	function handleFocusProp(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
		if (restoringFocusVisibleRef.current) {
			return;
		}
		onFocusProp?.(event);
	}

	function handleBlurProp(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
		if (restoringFocusVisibleRef.current) {
			return;
		}
		onBlurProp?.(event);
	}

	const defaultInputId = useBaseUiId(undefined, `${uid}-input`);
	const labelableId = useLabelableId(() => ({}), `${uid}-labelable`);
	const inputId = $derived(range ? defaultInputId : labelableId());

	const thumbMetadata = $derived({ inputId });

	const listItem = useCompositeListItem(() => ({ metadata: thumbMetadata }));

	const index = $derived(!range ? 0 : (indexProp ?? listItem.index));
	const last = $derived(index === sliderValues.length - 1);
	const thumbValue = $derived(sliderValues[index]);
	const thumbValuePercent = $derived(valueToPercent(thumbValue, context.min, context.max));

	let positionPercent = $state<number | undefined>();
	let isHydrating = $state(true);

	onMount(() => {
		isHydrating = false;
	});

	const safeLastUsedThumbIndex = $derived(
		context.lastUsedThumbIndex >= 0 && context.lastUsedThumbIndex < sliderValues.length
			? context.lastUsedThumbIndex
			: -1,
	);

	function getInsetPosition() {
		const control = controlRef.current;
		const thumb = thumbRef.current;
		if (!control || !thumb) {
			return;
		}

		const thumbRect = thumb.getBoundingClientRect();
		const controlRect = control.getBoundingClientRect();

		const side = vertical ? 'height' : 'width';
		// the total travel distance adjusted to account for the thumb size
		const controlSize = controlRect[side] - thumbRect[side];
		// px distance from the starting edge (inline-start or bottom) to the thumb center
		const thumbOffsetFromControlEdge =
			thumbRect[side] / 2 + (controlSize * thumbValuePercent) / 100;
		const nextPositionPercent = (thumbOffsetFromControlEdge / controlRect[side]) * 100;
		const nextInsetPosition = Number.isFinite(nextPositionPercent)
			? nextPositionPercent
			: undefined;

		positionPercent = nextInsetPosition;

		if (index === 0) {
			context.setIndicatorPosition((prevPosition) => [nextInsetPosition, prevPosition[1]]);
		} else if (last) {
			context.setIndicatorPosition((prevPosition) => [prevPosition[0], nextInsetPosition]);
		}
	}

	useIsoLayoutEffect(
		() => {
			if (context.inset) {
				queueMicrotask(getInsetPosition);
			}
		},
		() => [context.inset],
	);

	useIsoLayoutEffect(
		() => {
			if (context.inset) {
				getInsetPosition();
			}
		},
		() => [context.inset, thumbValuePercent],
	);

	useIsoLayoutEffect(
		() => {
			if (!context.inset) {
				return undefined;
			}

			const control = controlRef.current;
			const thumb = thumbRef.current;

			if (!control || !thumb) {
				return undefined;
			}

			const ResizeObserverCtor = ownerWindow(control).ResizeObserver;
			if (typeof ResizeObserverCtor !== 'function') {
				return undefined;
			}

			const resizeObserver = new ResizeObserverCtor(getInsetPosition);

			resizeObserver.observe(control);
			resizeObserver.observe(thumb);

			return () => {
				resizeObserver.disconnect();
			};
		},
		() => [context.inset],
	);

	const thumbStyle = $derived.by((): Record<string, unknown> => {
		const inset = context.inset;
		const startEdge = vertical ? 'bottom' : 'insetInlineStart';
		const crossOffsetProperty = vertical ? 'left' : 'top';

		let zIndex: number | undefined;
		if (range) {
			if (context.active === index) {
				zIndex = 2;
			} else if (safeLastUsedThumbIndex === index) {
				zIndex = 1;
			}
		} else if (context.active === index) {
			zIndex = 1;
		}

		if (!inset && !Number.isFinite(thumbValuePercent)) {
			return { ...visuallyHidden };
		}

		return {
			position: 'absolute',
			[startEdge]: inset ? 'var(--position)' : `${thumbValuePercent}%`,
			[crossOffsetProperty]: '50%',
			translate: `${(vertical || !rtl ? -1 : 1) * 50}% ${(vertical ? 1 : -1) * 50}%`,
			zIndex,
			...(inset && {
				'--position': `${positionPercent ?? 0}%`,
				visibility:
					(context.renderBeforeHydration && isHydrating) || positionPercent === undefined
						? 'hidden'
						: undefined,
			}),
		};
	});

	const cssWritingMode = $derived.by(() => {
		if (vertical) {
			return rtl ? 'vertical-rl' : 'vertical-lr';
		}
		return undefined;
	});

	const ariaLabel = $derived(
		typeof getAriaLabelProp === 'function' ? getAriaLabelProp(index) : ariaLabelProp,
	);

	function handleKeyDown(event: KeyboardEvent) {
		if (event.defaultPrevented) {
			return;
		}

		if (!ALL_KEYS.has(event.key)) {
			return;
		}

		if (COMPOSITE_KEYS.has(event.key)) {
			event.stopPropagation();
		}

		const { step, largeStep, min, max, minStepsBetweenValues } = context;

		let newValue = null;
		let keyDirection = 0;
		let increment = event.shiftKey ? largeStep : step;
		const roundedValue = roundValueToStep(thumbValue, step, min);
		switch (event.key) {
			case ARROW_UP:
				keyDirection = 1;
				break;
			case ARROW_RIGHT:
				keyDirection = rtl ? -1 : 1;
				break;
			case ARROW_DOWN:
				keyDirection = -1;
				break;
			case ARROW_LEFT:
				keyDirection = rtl ? 1 : -1;
				break;
			case PAGE_UP:
				increment = largeStep;
				keyDirection = 1;
				break;
			case PAGE_DOWN:
				increment = largeStep;
				keyDirection = -1;
				break;
			case END:
				newValue =
					range && Number.isFinite(sliderValues[index + 1])
						? sliderValues[index + 1] - step * minStepsBetweenValues
						: max;
				break;
			case HOME:
				newValue =
					range && Number.isFinite(sliderValues[index - 1])
						? sliderValues[index - 1] + step * minStepsBetweenValues
						: min;
				break;
			default:
				break;
		}

		if (keyDirection !== 0) {
			newValue = getNewValue(roundedValue, increment, keyDirection, min, max);
		}

		if (newValue !== null) {
			const input = event.currentTarget as HTMLInputElement;

			if (!matchesFocusVisible(input)) {
				restoringFocusVisibleRef.current = true;
				input.blur();
				input.focus({
					preventScroll: true,
					// Show `:focus-visible` after keyboard interaction, even if the
					// thumb was previously focused by a pointer.
					focusVisible: true,
				} as FocusOptions);
			}

			context.handleInputChange(newValue, index, event);
			event.preventDefault();
		}
	}

	const inputProps = $derived(
		mergeProps(
			{
				'aria-label': ariaLabel,
				'aria-labelledby': ariaLabelledByProp ?? (ariaLabel == null ? context.labelId : undefined),
				'aria-describedby': ariaDescribedByProp,
				'aria-orientation': context.orientation,
				'aria-valuenow': thumbValue,
				'aria-valuetext':
					typeof getAriaValueTextProp === 'function'
						? getAriaValueTextProp(
								formatNumber(thumbValue, context.locale, context.format),
								thumbValue,
								index,
							)
						: (ariaValueTextProp ??
							getDefaultAriaValueText(sliderValues, index, context.format, context.locale)),
				disabled,
				form: context.form,
				id: inputId,
				max: context.max,
				min: context.min,
				name: context.name,
				// Svelte: React's `onChange` on an input is the DOM `input` event.
				oninput(event: Event) {
					const input = event.currentTarget as HTMLInputElement;
					context.handleInputChange(input.valueAsNumber, index, event);
					// PORT: React writes a controlled input's value back after a change it didn't
					// apply. Svelte writes `value` only when it changes, so put it back here.
					if (thumbValue !== undefined && input.valueAsNumber !== thumbValue) {
						input.value = String(thumbValue);
					}
				},
				onfocus(event: FocusEvent) {
					const isRestoringFocusVisible = restoringFocusVisibleRef.current;
					restoringFocusVisibleRef.current = false;
					context.setActive(index);
					setFocused(true);

					if (isRestoringFocusVisible) {
						event.stopPropagation();
					}
				},
				onblur(event: FocusEvent) {
					if (restoringFocusVisibleRef.current) {
						event.stopPropagation();
						return;
					}

					context.setActive(-1);

					// Keep field-level blur logic from running while focus moves to another thumb
					// of the same slider, so validation doesn't commit mid-interaction.
					if (
						thumbRefs.current.some((thumb) =>
							contains(thumb, event.relatedTarget as Element | null),
						)
					) {
						return;
					}

					field.setTouched(true);
					setFocused(false);

					if (field.validationMode === 'onBlur') {
						const { min, max, isArrayValue, values } = context;
						validation.commit(getSliderValue(values[index], index, min, max, isArrayValue, values));
					}
				},
				onkeydown: handleKeyDown,
				step: context.step,
				style: styleToString({
					...visuallyHidden,
					// So that VoiceOver's focus indicator matches the thumb's dimensions
					width: '100%',
					height: '100%',
					writingMode: cssWritingMode,
				}),
				tabindex: tabIndexProp,
				type: 'range',
				value: thumbValue ?? '',
			},
			(props) => validation.getValidationProps(disabled, props as Record<string, unknown>),
			{ onfocus: handleFocusProp, onblur: handleBlurProp, onkeydown: onKeyDownProp },
		) as HTMLInputAttributes,
	);

	// As Base UI's `useMergedRefs(inputRef, validation.inputRef, inputRefProp)`.
	function attachInput(node: HTMLInputElement) {
		inputRef.current = node;
		validation.inputRef.current = node;
		return () => {
			if (inputRef.current === node) {
				inputRef.current = null;
			}
			if (validation.inputRef.current === node) {
				validation.inputRef.current = null;
			}
		};
	}

	// Svelte: React also writes a controlled input's `value` attribute, which the prehydration
	// script reads.
	function syncValueAttribute(node: HTMLInputElement) {
		node.setAttribute('value', thumbValue == null ? '' : String(thumbValue));
	}

	const thumbProps = $derived(
		mergeProps(
			{
				[SliderThumbDataAttributes.index]: index,
				id,
				onpointerdown(event: PointerEvent) {
					// Keep disabled thumbs from writing transient pointer state.
					if (disabled) {
						return;
					}

					pressedThumbIndexRef.current = index;
					const midpoint = getMidpoint(event.currentTarget as HTMLElement, vertical);
					pressedThumbCenterOffsetRef.current =
						(vertical ? event.clientY : event.clientX) - midpoint;
				},
				style: thumbStyle,
			},
			elementProps,
		),
	);
</script>

{#snippet content()}
	{@render children?.()}
	<input
		{...inputProps}
		bind:this={inputRefProp}
		{@attach attachInput}
		{@attach syncValueAttribute}
	/>
	<!-- Rendered with the last thumb to ensure all preceding thumbs are already in the DOM. -->
	{#if context.inset && last && context.renderBeforeHydration}
		<PrehydrationScript script={prehydrationScript} />
	{/if}
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	refs={[listItem.ref, thumbRef]}
	stateAttributesMapping={sliderStateAttributesMapping}
	props={thumbProps}
	children={content}
/>
