<!-- Ported from mui/base-ui packages/react/src/accordion/root/AccordionRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Value = any">
	import { EMPTY_ARRAY } from '../base/utils/empty.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { warn } from '../base/utils/warn.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import { setAccordionRootContext } from '../base/react/accordion/root/AccordionRootContext.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { StateAttributesMapping } from '../internal/render.js';
	import type {
		AccordionRootChangeEventDetails,
		AccordionRootProps,
		AccordionRootState,
		AccordionValue,
	} from './types.js';

	const rootStateAttributesMapping: StateAttributesMapping<AccordionRootState> = {
		value: () => null,
	};

	/**
	 * Groups all parts of the accordion.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Accordion](https://base-ui.com/react/components/accordion)
	 */
	let {
		render,
		class: className,
		disabled = false,
		hiddenUntilFound: hiddenUntilFoundProp,
		keepMounted: keepMountedProp,
		loopFocus: _loopFocus,
		onValueChange,
		multiple = false,
		orientation = 'vertical',
		value: valueProp = $bindable(),
		defaultValue: defaultValueProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: AccordionRootProps<Value> = $props();

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (hiddenUntilFoundProp && keepMountedProp === false) {
				warn(
					'The `keepMounted={false}` prop on `Accordion.Root` is ignored when `hiddenUntilFound` is enabled, since panels must remain mounted while closed.',
				);
			}
		});
	}

	const accordionItemRefs: { current: Array<HTMLElement | null> } = { current: [] };

	const valueState = useControlled<AccordionValue<Value>>({
		controlled: () => valueProp,
		default: () => defaultValueProp ?? EMPTY_ARRAY,
		name: 'Accordion',
		state: 'value',
	});
	const value = $derived(valueState.value);

	function handleValueChange(
		newValue: Value,
		nextOpen: boolean,
		details: AccordionRootChangeEventDetails,
	) {
		let nextValue: AccordionValue<Value>;
		if (!multiple) {
			nextValue = value[0] === newValue ? [] : [newValue];
		} else if (nextOpen) {
			// Not `concat`: an item value can itself be an array, which `concat` would flatten.
			nextValue = [...value, newValue];
		} else {
			nextValue = value.filter((v) => v !== newValue);
		}

		onValueChange?.(nextValue, details);
		if (details.isCanceled) {
			return;
		}
		valueState.setValue(nextValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled accordion writes the new
		// value back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = nextValue;
		}
	}

	const rootState: AccordionRootState<Value> = $derived({
		value,
		disabled,
		orientation,
	});

	setAccordionRootContext({
		get disabled() {
			return disabled;
		},
		handleValueChange,
		get hiddenUntilFound() {
			return hiddenUntilFoundProp ?? false;
		},
		get keepMounted() {
			return keepMountedProp ?? false;
		},
		get state() {
			return rootState;
		},
		get value() {
			return value;
		},
	});
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

<CompositeList elementsRef={accordionItemRefs}>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		stateAttributesMapping={rootStateAttributesMapping}
		props={elementProps}
		children={content}
	/>
</CompositeList>
