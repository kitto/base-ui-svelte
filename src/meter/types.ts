// Public types for Meter, following Base UI 1.9's `Meter.*.Props` and `Meter.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- Base UI's empty state
export interface MeterRootState {}

export interface MeterRootProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<MeterRootState, HTMLDivElement> {
	/**
	 * Options to format the value.
	 */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * A function that returns a string value that provides a human-readable text alternative for `aria-valuenow`, the current value of the meter.
	 */
	getAriaValueText?: ((formattedValue: string, value: number) => string) | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The maximum value
	 * @default 100
	 */
	max?: number | undefined;
	/**
	 * The minimum value
	 * @default 0
	 */
	min?: number | undefined;
	/**
	 * The current value.
	 */
	value: number;
	children?: Snippet | undefined;
}

export interface MeterTrackState extends MeterRootState {}

export interface MeterTrackProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<MeterTrackState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface MeterIndicatorState extends MeterRootState {}

export interface MeterIndicatorProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<MeterIndicatorState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface MeterLabelState extends MeterRootState {}

export interface MeterLabelProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<MeterLabelState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

export interface MeterValueState extends MeterRootState {}

export interface MeterValueProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<MeterValueState, HTMLSpanElement> {
	/**
	 * Renders the value. Receives the formatted value and the raw value. Without it, the
	 * formatted value is rendered.
	 */
	children?: Snippet<[formattedValue: string, value: number]> | null | undefined;
}

/** Kept from base-ui-svelte. */
export type MeterContext = import('../base/react/meter/root/MeterRootContext.js').MeterRootContext;
