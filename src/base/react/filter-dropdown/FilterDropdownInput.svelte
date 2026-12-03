<!--
	Svelte port of packages/react/src/filter-dropdown/input/FilterDropdownInput.tsx @ v1.9.0
	Svelte: React's `onChange` is the DOM `input` event. The value is controlled: an edit the root
	doesn't take is reverted after the event, as React reverts a controlled input.
-->
<script lang="ts">
	import { platform } from '../../utils/platform/index.js';
	import { useBaseUiId } from '../internals/useBaseUiId.js';
	import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../internals/reasons.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import RenderElement from '../../../internal/render-element.svelte';
	import type { RefLike } from '../../../internal/refs.js';
	import {
		useFilterDropdownItemContext,
		useFilterDropdownRootContext,
		useFilterDropdownValueContext,
	} from './FilterDropdownRootContext.svelte.js';
	import { isRefocusingOwner, refocusOwner } from './refocusOwner.js';
	import type { FilterDropdownInputHostProps, FilterDropdownInputState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		refs,
		id: idProp,
		disabled,
		activeItemId,
		navigationProps,
		...elementProps
	}: FilterDropdownInputHostProps & {
		refs?: ReadonlyArray<RefLike | null | undefined> | undefined;
	} = $props();

	const uid = $props.id();
	// Browsers flag a form field with neither an id nor a name.
	const id = $derived(useBaseUiId(idProp, uid));

	const context = useFilterDropdownRootContext();
	const itemContext = useFilterDropdownItemContext();
	const value = useFilterDropdownValueContext();

	// IME text isn't committed until the composition ends, so filtering waits for it.
	let composingValue = $state<string | null>(null);
	let isComposing = false;
	// The text the last `compositionend` committed, until the next `input`.
	let committedComposition: string | null = null;

	function commitValue(nextValue: string, nativeEvent: Event) {
		// The input keeps focus until the popup unmounts. An edit made while it animates out would
		// land after the close reset the query and carry over into the next open.
		if (!context.open) {
			return;
		}
		const reason = nextValue === '' ? REASONS.inputClear : REASONS.inputChange;
		context.onValueChange(nextValue, createChangeEventDetails(reason, nativeEvent));
	}

	function revertUncommittedValue(input: HTMLInputElement) {
		const expected = composingValue ?? value.current;
		if (input.value !== expected) {
			input.value = expected;
		}
	}

	const inputState: FilterDropdownInputState = $derived({
		highlighted: context.inputFocusVisible && (!context.keyboardModality || activeItemId == null),
	});

	const ownProps = $derived({
		id,
		type: 'text',
		disabled: context.disabled || disabled,
		'aria-activedescendant': activeItemId,
		role: 'searchbox',
		inputmode: 'search',
		autocomplete: 'off',
		spellcheck: 'false',
		autocorrect: 'off',
		autocapitalize: 'none',
		'aria-controls': context.listId,
		value: composingValue ?? value.current,
		oncompositionstart(event: CompositionEvent) {
			// Some Android keyboards treat all typing as one composition.
			if (platform.os.android) {
				return;
			}
			isComposing = true;
			composingValue = (event.currentTarget as HTMLInputElement).value;
		},
		oncompositionend(event: CompositionEvent) {
			if (!isComposing) {
				return;
			}
			const input = event.currentTarget as HTMLInputElement;
			isComposing = false;
			composingValue = null;
			committedComposition = input.value;
			commitValue(input.value, event);
			revertUncommittedValue(input);
		},
		oninput(event: Event) {
			const input = event.currentTarget as HTMLInputElement;
			if (isComposing) {
				composingValue = input.value;
				return;
			}
			// Svelte: Chrome follows `compositionend` with a non-composing `input` for the same text.
			// React's value tracker drops that `onChange` because the value did not change; a native
			// listener sees it, so skip it here rather than committing the composition twice (or, when a
			// controlled value refused the commit, the reverted text).
			const afterComposition = committedComposition;
			committedComposition = null;
			if (
				afterComposition !== null &&
				(input.value === afterComposition || input.value === value.current)
			) {
				return;
			}
			try {
				commitValue(input.value, event);
			} finally {
				revertUncommittedValue(input);
			}
		},
		onkeydown() {
			context.setKeyboardModality(true);
		},
		onpointerdown() {
			context.setKeyboardModality(false);
		},
		onmouseenter(event: MouseEvent) {
			context.setKeyboardModality(false);
			// Take focus so typing filters immediately.
			if (context.open) {
				refocusOwner(event.currentTarget as HTMLElement);
			}
		},
		onfocus(event: FocusEvent) {
			context.setInputFocusVisible(true);

			// A screen reader that followed `aria-activedescendant` put real focus on the item, so
			// focus returning from an item means the user moved back to the input on purpose and
			// the highlight no longer reflects where they are. The list's own key replay and
			// pointer refocus also pass through here and keep it.
			if (context.autoHighlight === 'always' || isRefocusingOwner()) {
				return;
			}
			const from = event.relatedTarget as HTMLElement | null;
			if (from !== null && itemContext.listRef.current.includes(from)) {
				context.setActiveIndex(null);
			}
		},
		onblur() {
			context.setInputFocusVisible(false);
		},
	});
</script>

<RenderElement
	tag="input"
	{render}
	class={className}
	{style}
	state={inputState}
	bind:ref
	refs={[...(refs ?? []), context.focusOwnerRef]}
	props={mergeProps(navigationProps, ownProps, elementProps)}
/>
