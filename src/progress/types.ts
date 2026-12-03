// Public types for Progress, following Base UI 1.9's `Progress.*.Props` and `Progress.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export type ProgressStatus = 'indeterminate' | 'progressing' | 'complete';

export interface ProgressRootState {
	/**
	 * The current status.
	 */
	status: ProgressStatus;
}

export interface ProgressRootProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ProgressRootState, HTMLDivElement> {
	/**
	 * Options to format the value.
	 */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * Accepts a function which returns a string value that provides a human-readable text alternative for the current value of the progress bar.
	 */
	getAriaValueText?: ((formattedValue: string, value: number | null) => string) | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The maximum value.
	 * @default 100
	 */
	max?: number | undefined;
	/**
	 * The minimum value.
	 * @default 0
	 */
	min?: number | undefined;
	/**
	 * The current value. The component is indeterminate when value is `null`.
	 */
	value: number | null;
	children?: Snippet | undefined;
}

export interface ProgressTrackState extends ProgressRootState {}

export interface ProgressTrackProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ProgressTrackState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ProgressIndicatorState extends ProgressRootState {}

export interface ProgressIndicatorProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ProgressIndicatorState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ProgressLabelState extends ProgressRootState {}

export interface ProgressLabelProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<ProgressLabelState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

export interface ProgressValueState extends ProgressRootState {}

export interface ProgressValueProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<ProgressValueState, HTMLSpanElement> {
	/**
	 * Renders the value. Receives the formatted value (`'indeterminate'` while indeterminate) and
	 * the raw value. Without it, the formatted value is rendered.
	 */
	children?: Snippet<[formattedValue: string | null, value: number | null]> | null | undefined;
}

/** Kept from base-ui-svelte. */
export type ProgressContext =
	import('../base/react/progress/root/ProgressRootContext.js').ProgressRootContext;
