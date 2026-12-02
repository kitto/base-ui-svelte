// Ported from mui/base-ui packages/react/src/internals/use-button/useButton.ts @ v1.9.0
// Svelte: parameters come through a getter; `getButtonProps` reads them when called, so call it
// inside `$derived` or a template. Handler names are lowercase. Call during component init.
import { untrack } from 'svelte';
import { isHTMLElement } from '@floating-ui/utils/dom';
import { error } from '../../../utils/error.js';
import { makeEventPreventable, mergeProps } from '../../../../internal/merge-props.js';
import type { BaseUIEvent } from '../../../../internal/merge-props.js';
import { useCompositeRootContext } from '../composite/root/CompositeRootContext.svelte.js';
import { useFocusableWhenDisabled } from '../../utils/useFocusableWhenDisabled.js';
import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';

export function useButton(
	getParameters: () => UseButtonParameters = () => ({}),
): UseButtonReturnValue {
	const parameters = () => {
		const {
			disabled = false,
			focusableWhenDisabled,
			tabIndex = 0,
			native: isNativeButton = true,
			composite: compositeProp,
		} = getParameters();
		return { disabled, focusableWhenDisabled, tabIndex, isNativeButton, compositeProp };
	};

	let element: HTMLElement | null = null;

	const compositeRootContext = useCompositeRootContext(true);
	const isCompositeItem = () => parameters().compositeProp ?? compositeRootContext !== undefined;

	const focusableWhenDisabledProps = () => {
		const { focusableWhenDisabled, disabled, tabIndex, isNativeButton } = parameters();
		return useFocusableWhenDisabled({
			focusableWhenDisabled,
			disabled,
			composite: isCompositeItem(),
			tabIndex,
			isNativeButton,
		}).props;
	};

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			const isNativeButton = parameters().isNativeButton;
			untrack(() => {
				if (!element) {
					return;
				}

				const isButtonTag = isButtonElement(element);

				if (isNativeButton) {
					if (!isButtonTag) {
						const message =
							'A component that acts as a button expected a native <button> because the ' +
							'`nativeButton` prop is true. Rendering a non-<button> removes native button ' +
							'semantics, which can impact forms and accessibility. Use a real <button> in the ' +
							'`render` prop, or set `nativeButton` to `false`.';
						error(message);
					}
				} else if (isButtonTag) {
					const message =
						'A component that acts as a button expected a non-<button> because the `nativeButton` ' +
						'prop is false. Rendering a <button> keeps native behavior while Base UI applies ' +
						'non-native attributes and handlers, which can add unintended extra attributes (such ' +
						'as `role` or `aria-disabled`). Use a non-<button> in the `render` prop, or set ' +
						'`nativeButton` to `true`.';
					error(message);
				}
			});
		});
	}

	// handles a disabled composite button rendering another button, e.g.
	// <Toolbar.Button disabled render={<Menu.Trigger />} />
	// the `disabled` prop needs to pass through 2 `useButton`s then finally
	// delete the `disabled` attribute from DOM
	const updateDisabled = () => {
		const current = element;

		if (!isButtonElement(current)) {
			return;
		}

		if (
			isCompositeItem() &&
			parameters().disabled &&
			focusableWhenDisabledProps().disabled === undefined &&
			current.disabled
		) {
			current.disabled = false;
		}
	};

	$effect(() => {
		void parameters().disabled;
		void isCompositeItem();
		untrack(updateDisabled);
	});

	const getButtonProps = (externalProps: GenericButtonProps = {}) => {
		const { disabled, isNativeButton } = parameters();
		const composite = isCompositeItem();
		const {
			onclick: externalOnClick,
			onmousedown: externalOnMouseDown,
			onkeyup: externalOnKeyUp,
			onkeydown: externalOnKeyDown,
			onpointerdown: externalOnPointerDown,
			...otherExternalProps
		} = externalProps;

		return mergeProps(
			{
				onclick(event: MouseEvent) {
					if (disabled) {
						event.preventDefault();
						return;
					}
					externalOnClick?.(event);
				},
				onmousedown(event: MouseEvent) {
					if (!disabled) {
						externalOnMouseDown?.(event);
					}
				},
				onkeydown(event: BaseUIEvent<KeyboardEvent>) {
					if (disabled) {
						return;
					}

					makeEventPreventable(event);
					externalOnKeyDown?.(event);
					if (event.baseUIHandlerPrevented) {
						return;
					}

					const isCurrentTarget = event.target === event.currentTarget;
					const currentTarget = event.currentTarget as Element;
					const isButton = isButtonElement(currentTarget);
					const isLink = !isNativeButton && isValidLinkElement(currentTarget);
					const shouldClick = isCurrentTarget && (isNativeButton ? isButton : !isLink);
					const isEnterKey = event.key === 'Enter';
					const isSpaceKey = event.key === ' ';
					const role = currentTarget.getAttribute('role');
					const isTextNavigationRole =
						role?.startsWith('menuitem') || role === 'option' || role === 'gridcell';

					if (isCurrentTarget && composite && isSpaceKey) {
						if (event.defaultPrevented && isTextNavigationRole) {
							return;
						}

						event.preventDefault();

						// Only a native-mode item that isn't a real <button> is excluded.
						if (!isNativeButton || isButton) {
							event.preventBaseUIHandler();
							dispatchClickWithModifiers(currentTarget, event);
						}

						return;
					}

					// Keyboard accessibility for native and non-native elements.
					if (!shouldClick || isNativeButton || (!isSpaceKey && !isEnterKey)) {
						// Space activates links on keyup (`role="button"` semantics, matching the
						// composite path); prevent the page scroll Space would otherwise trigger.
						// Enter is left to the browser's native link activation.
						if (isCurrentTarget && isLink && isSpaceKey) {
							event.preventDefault();
						}
						return;
					}

					// Match native buttons: preventing the keydown's default cancels activation.
					if (event.defaultPrevented) {
						return;
					}

					event.preventDefault();

					if (isEnterKey) {
						event.preventBaseUIHandler();
						dispatchClickWithModifiers(currentTarget, event);
					}
				},
				onkeyup(event: BaseUIEvent<KeyboardEvent>) {
					if (disabled) {
						return;
					}

					// calling preventDefault in keyUp on a <button> will not dispatch a click event if Space is pressed
					// https://codesandbox.io/p/sandbox/button-keyup-preventdefault-dn7f0
					makeEventPreventable(event);
					externalOnKeyUp?.(event);

					if (
						event.target === event.currentTarget &&
						isNativeButton &&
						composite &&
						isButtonElement(event.currentTarget as HTMLElement) &&
						event.key === ' '
					) {
						event.preventDefault();
						return;
					}

					if (event.baseUIHandlerPrevented) {
						return;
					}

					// Keyboard accessibility for non interactive elements.
					// Match native buttons: preventing the keyup's default cancels Space activation.
					// Limitation: unlike a native <button>, a prevented *keydown* cannot cancel the
					// activation — no state is kept between keydown and keyup, so we can't tell
					// whether the keydown was prevented or even happened on this element.
					if (
						event.target === event.currentTarget &&
						!isNativeButton &&
						!composite &&
						!event.defaultPrevented &&
						event.key === ' '
					) {
						event.preventBaseUIHandler();
						dispatchClickWithModifiers(event.currentTarget as Element, event);
					}
				},
				onpointerdown(event: PointerEvent) {
					if (disabled) {
						event.preventDefault();
						return;
					}
					externalOnPointerDown?.(event);
				},
			},
			isNativeButton ? { type: 'button' } : { role: 'button' },
			focusableWhenDisabledProps(),
			otherExternalProps,
		);
	};

	const buttonRef = (node: HTMLElement | null) => {
		element = node;
		updateDisabled();
	};

	return {
		getButtonProps,
		buttonRef,
	};
}

function isButtonElement(elem: Element | null): elem is HTMLButtonElement {
	return isHTMLElement(elem) && elem.tagName === 'BUTTON';
}

function isValidLinkElement(elem: Element | null): elem is HTMLAnchorElement {
	return isHTMLElement(elem) && elem.tagName === 'A' && Boolean((elem as HTMLAnchorElement).href);
}

interface GenericButtonProps extends Record<string, unknown> {
	onclick?: ((event: MouseEvent) => void) | undefined;
	onmousedown?: ((event: MouseEvent) => void) | undefined;
	onkeyup?: ((event: BaseUIEvent<KeyboardEvent>) => void) | undefined;
	onkeydown?: ((event: BaseUIEvent<KeyboardEvent>) => void) | undefined;
	onpointerdown?: ((event: PointerEvent) => void) | undefined;
}

export interface UseButtonParameters {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the button may receive focus even if it is disabled.
	 * @default false
	 */
	focusableWhenDisabled?: boolean | undefined;
	tabIndex?: number | undefined;
	/**
	 * Whether the component is being rendered as a native button.
	 * @default true
	 */
	native?: boolean | undefined;
	/**
	 * Whether the button is part of a composite widget.
	 */
	composite?: boolean | undefined;
}

export interface UseButtonReturnValue {
	/**
	 * Resolver for the button props.
	 * @param externalProps additional props for the button
	 * @returns props that should be spread on the button
	 */
	getButtonProps: (externalProps?: Record<string, unknown>) => Record<string, unknown>;
	/**
	 * A ref to the button DOM element.
	 */
	buttonRef: (element: HTMLElement | null) => void;
}

export interface UseButtonState {}
