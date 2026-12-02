// Public types for Radio, following Base UI 1.9's `Radio.*.Props` and `Radio.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export interface RadioRootState extends FieldRootState {
	/**
	 * Whether the radio button is currently selected.
	 */
	checked: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the user should be unable to select the radio button.
	 */
	readOnly: boolean;
	/**
	 * Whether the user must choose a value before submitting a form.
	 */
	required: boolean;
}

export interface RadioRootProps<Value = any>
	extends
		Omit<ElementAttributes<HTMLElement>, 'id'>,
		BaseUIComponentProps<RadioRootState, HTMLElement> {
	/**
	 * The radio's content. Receives the radio state, as in base-ui-svelte.
	 */
	children?: Snippet<[RadioRootState]> | undefined;
	/**
	 * The id of the input element.
	 */
	id?: string | undefined;
	/**
	 * The unique identifying value of the radio in a group.
	 */
	value: Value;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user must choose a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the user should be unable to select the radio button.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * A ref to access the hidden `<input>` element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `true` if the rendered element is a native button.
	 * @default false
	 */
	nativeButton?: boolean | undefined;
}

export interface RadioIndicatorState extends RadioRootState {
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface RadioIndicatorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<RadioIndicatorState, HTMLSpanElement> {
	children?: Snippet | undefined;
	/**
	 * Whether to keep the HTML element in the DOM when the radio button is inactive.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
