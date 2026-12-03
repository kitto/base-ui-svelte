// Public types for Slider, following Base UI 1.9's `Slider.*.Props` and `Slider.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLInputAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { Orientation } from '../base/react/internals/types.js';
import type {
	BaseUIChangeEventDetails,
	BaseUIGenericEventDetails,
} from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';

type ElementAttributes<El extends HTMLElement, Attrs = HTMLAttributes<El>> = Omit<
	Attrs,
	'class' | 'style' | 'children'
>;

export interface SliderRootState extends FieldRootState {
	/**
	 * The index of the active thumb.
	 */
	activeThumbIndex: number;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the thumb is currently being dragged.
	 */
	dragging: boolean;
	/**
	 * The maximum value.
	 */
	max: number;
	/**
	 * The minimum value.
	 */
	min: number;
	/**
	 * The minimum steps between values in a range slider.
	 * @default 0
	 */
	minStepsBetweenValues: number;
	/**
	 * The component orientation.
	 */
	orientation: Orientation;
	/**
	 * The step increment of the slider when incrementing or decrementing. It will snap
	 * to multiples of this value. Decimal values are supported.
	 * @default 1
	 */
	step: number;
	/**
	 * The raw number value of the slider.
	 */
	values: readonly number[];
}

export interface SliderRootChangeEventCustomProperties {
	/**
	 * The index of the active thumb at the time of the change.
	 */
	activeThumbIndex: number;
}

export type SliderRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.trackPress
	| typeof REASONS.drag
	| typeof REASONS.keyboard
	| typeof REASONS.none;
export type SliderRootChangeEventDetails = BaseUIChangeEventDetails<
	SliderRootChangeEventReason,
	SliderRootChangeEventCustomProperties
>;

export type SliderRootCommitEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.trackPress
	| typeof REASONS.drag
	| typeof REASONS.keyboard
	| typeof REASONS.none;
export type SliderRootCommitEventDetails = BaseUIGenericEventDetails<SliderRootCommitEventReason>;

export interface SliderRootProps<
	Value extends number | readonly number[] = number | readonly number[],
>
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'defaultValue'>,
		BaseUIComponentProps<SliderRootState, HTMLDivElement> {
	/**
	 * The uncontrolled value of the slider when it's initially rendered.
	 *
	 * To render a controlled slider, use the `value` prop instead.
	 */
	defaultValue?: Value | undefined;
	/**
	 * Whether the slider should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Options to format the value.
	 */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The maximum allowed value of the slider.
	 * Should not be equal to min.
	 * @default 100
	 */
	max?: number | undefined;
	/**
	 * The minimum allowed value of the slider.
	 * Should not be equal to max.
	 * @default 0
	 */
	min?: number | undefined;
	/**
	 * The minimum steps between values in a range slider.
	 * @default 0
	 */
	minStepsBetweenValues?: number | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the slider inputs.
	 * Useful when the slider is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * The component orientation.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
	/**
	 * The granularity with which the slider can step through values. (A "discrete" slider.)
	 * The `min` prop serves as the origin for the valid values.
	 * We recommend (max - min) to be evenly divisible by the step.
	 * @default 1
	 */
	step?: number | undefined;
	/**
	 * The granularity with which the slider can step through values when using Page Up/Page Down or Shift + Arrow Up/Arrow Down.
	 * @default 10
	 */
	largeStep?: number | undefined;
	/**
	 * How the thumb(s) are aligned relative to `Slider.Control` when the value is at `min` or `max`:
	 * - `center`: The center of the thumb is aligned with the control edge
	 * - `edge`: The thumb is inset within the control such that its edge is aligned with the control edge
	 * - `edge-client-only`: Same as `edge` but renders after hydration on the client, reducing bundle size in return
	 * @default 'center'
	 */
	thumbAlignment?: 'center' | 'edge' | 'edge-client-only' | undefined;
	/**
	 * Controls how thumbs behave when they collide during pointer interactions.
	 *
	 * - `'push'` (default): Thumbs push each other without restoring their previous positions when dragged back.
	 * - `'swap'`: Thumbs swap places when dragged past each other.
	 * - `'none'`: Thumbs cannot move past each other; excess movement is ignored.
	 *
	 * @default 'push'
	 */
	thumbCollisionBehavior?: 'push' | 'swap' | 'none' | undefined;
	/**
	 * The value of the slider. Bindable.
	 * For range sliders, provide an array with one value per thumb.
	 */
	value?: Value | undefined;
	/**
	 * Callback function that is fired when the slider's value changed.
	 * Receives the new value as the first argument; the originating event is
	 * available as `eventDetails.event`. The value is also reflected on
	 * `eventDetails.event.target.value` for form integration.
	 *
	 * The `eventDetails.reason` indicates what triggered the change:
	 *
	 * - `'input-change'` when the hidden range input emits a change event (for example, via form integration)
	 * - `'track-press'` when the control track is pressed
	 * - `'drag'` while dragging a thumb
	 * - `'keyboard'` for keyboard input
	 * - `'none'` when the change is triggered without a specific interaction
	 */
	onValueChange?:
		| ((
				value: Value extends number ? number : Value,
				eventDetails: SliderRootChangeEventDetails,
		  ) => void)
		| undefined;
	/**
	 * Callback function that is fired when a value change is committed.
	 * Does not fire if the value did not change, or if the change was canceled.
	 * **Warning**: This is a generic event, not a change event.
	 *
	 * The `eventDetails.reason` indicates what triggered the commit:
	 *
	 * - `'drag'` while dragging a thumb
	 * - `'track-press'` when the control track is pressed
	 * - `'keyboard'` for keyboard input
	 * - `'input-change'` when the hidden range input emits a change event (for example, via form integration)
	 * - `'none'` when the commit occurs without a specific interaction
	 */
	onValueCommitted?:
		| ((
				value: Value extends number ? number : Value,
				eventDetails: SliderRootCommitEventDetails,
		  ) => void)
		| undefined;
	children?: Snippet | undefined;
}

/** The root context type. Kept from base-ui-svelte. */
export type { SliderRootContext as SliderContext } from '../base/react/slider/root/SliderRootContext.js';

/** Kept from base-ui-svelte. */
export type SliderOrientation = Orientation;
/** Kept from base-ui-svelte. */
export type SliderValue = number | readonly number[];

export interface SliderThumbMetadata {
	inputId: string | undefined;
}

export interface SliderLabelState extends SliderRootState {}

export interface SliderLabelProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<SliderLabelState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SliderValueState extends SliderRootState {}

export interface SliderValueProps
	extends
		ElementAttributes<HTMLOutputElement, HTMLAttributes<HTMLOutputElement>>,
		BaseUIComponentProps<SliderValueState, HTMLOutputElement> {
	/**
	 * Replaces the default text. Receives the formatted values and the raw values.
	 */
	children?:
		| Snippet<[formattedValues: readonly string[], values: readonly number[]]>
		| null
		| undefined;
}

export interface SliderControlState extends SliderRootState {}

export interface SliderControlProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SliderControlState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SliderTrackState extends SliderRootState {}

export interface SliderTrackProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SliderTrackState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SliderIndicatorState extends SliderRootState {}

export interface SliderIndicatorProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SliderIndicatorState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SliderThumbState extends SliderRootState {}

type InputHandlers = Pick<HTMLInputAttributes, 'onblur' | 'onfocus' | 'onkeydown'>;

export interface SliderThumbProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'onblur' | 'onfocus' | 'onkeydown' | 'tabindex'>,
		BaseUIComponentProps<SliderThumbState, HTMLDivElement> {
	/**
	 * Whether the thumb should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * A string value forwarded to the [`aria-valuetext`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-valuetext) attribute of the `input`.
	 * Ignored when `getAriaValueText` is provided.
	 */
	'aria-valuetext'?: string | undefined | null;
	/**
	 * A function which returns a string value for the [`aria-label`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-label) attribute of the `input`.
	 */
	getAriaLabel?: ((index: number) => string) | null | undefined;
	/**
	 * A function which returns a string value for the [`aria-valuetext`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-valuetext) attribute of the `input`.
	 * This is important for screen reader users.
	 */
	getAriaValueText?:
		| ((formattedValue: string, value: number, index: number) => string)
		| null
		| undefined;
	/**
	 * The index of the thumb which corresponds to the index of its value in the
	 * `value` or `defaultValue` array.
	 * This prop is required to support server-side rendering for range sliders
	 * with multiple thumbs.
	 */
	index?: number | undefined;
	/**
	 * The nested input element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * A blur handler forwarded to the `input`.
	 */
	onblur?: InputHandlers['onblur'];
	/**
	 * A focus handler forwarded to the `input`.
	 */
	onfocus?: InputHandlers['onfocus'];
	/**
	 * A keydown handler forwarded to the `input`.
	 */
	onkeydown?: InputHandlers['onkeydown'];
	/**
	 * Optional tab index attribute forwarded to the `input`.
	 */
	tabindex?: number | undefined;
	children?: Snippet | undefined;
}
