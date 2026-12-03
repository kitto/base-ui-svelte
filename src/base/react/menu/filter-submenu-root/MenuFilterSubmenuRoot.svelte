<!--
	Svelte port of packages/react/src/menu/filter-submenu-root/MenuFilterSubmenuRoot.tsx @ v1.9.0
	The filterable implementation of `Menu.SubmenuRoot`, rendered in its place when the submenu root
	sits inside `Menu.FilterProvider`.
-->
<script lang="ts">
	import { isHTMLElement } from '@floating-ui/utils/dom';
	import { ownerDocument } from '../../../utils/owner.js';
	import { activeElement } from '../../../utils/shadowDom.js';
	import MenuRootInternal from '../root/MenuRootInternal.svelte';
	import type { MenuRootChangeEventDetails } from '../root/MenuRoot.js';
	import { useMenuRootContext } from '../root/MenuRootContext.svelte.js';
	import { isKeyboardOpen } from '../utils/isKeyboardOpen.js';
	import { REASONS } from '../../internals/reasons.js';
	import type { MenuFilterProviderInternalOptions } from '../filter-provider/MenuFilterProviderContext.svelte.js';
	import type { MenuSubmenuRootProps } from '../../../../menu/types.js';
	import MenuFilterDropdown from '../filter-root/MenuFilterDropdown.svelte';
	import MenuFilterSubmenuNavigation from './MenuFilterSubmenuNavigation.svelte';

	type ParentReference = { reference: HTMLElement; trigger: HTMLElement };

	let { props }: { props: MenuSubmenuRootProps & MenuFilterProviderInternalOptions } = $props();

	const parent = useMenuRootContext();
	const parentStore = parent.store;

	const parentDisabled = $derived(parentStore.useState('disabled'));

	const virtualFocusRef: { current: HTMLElement | null } = { current: null };
	const autoHighlight = $derived(props.autoHighlight ?? false);

	let parentReference: ParentReference | null = null;

	function handleSubmenuEnter(trigger: HTMLElement, event: KeyboardEvent | undefined) {
		const focusedElement = parent.virtualFocus
			? parentStore.context.virtualFocusRef?.current
			: activeElement(ownerDocument(trigger));

		if (isHTMLElement(focusedElement)) {
			parentReference = { reference: focusedElement, trigger };
			parentStore.setActiveIndex(null, event ? REASONS.keyboard : REASONS.none, event);
		}
	}

	function highlightTrigger(trigger: HTMLElement, event: Event | undefined) {
		parentStore.highlightItem(trigger, REASONS.keyboard, event);
	}

	function handleSubmenuExit(event: KeyboardEvent) {
		const reference = parentReference;
		if (!reference) {
			return;
		}

		reference.reference.focus({ preventScroll: true });
		highlightTrigger(reference.trigger, event);
	}

	function handleOpenChange(nextOpen: boolean, details: MenuRootChangeEventDetails) {
		props.onOpenChange?.(nextOpen, details);
		if (details.isCanceled) {
			return;
		}

		if (!nextOpen) {
			if (details.reason === REASONS.escapeKey && isHTMLElement(details.trigger)) {
				highlightTrigger(details.trigger, details.event);
				// The popup returns focus through `getReturnElement`, so point it at the element that
				// can hold real focus: the parent's input, not its untabbable trigger.
				parentReference = {
					reference: parent.virtualFocus
						? (parentStore.context.virtualFocusRef?.current ?? details.trigger)
						: details.trigger,
					trigger: details.trigger,
				};
			}
			return;
		}

		parentReference = null;
		if (isHTMLElement(details.trigger) && isKeyboardOpen(details.reason, details.event)) {
			// A keyboard click reports its click, which isn't the key that opened the submenu.
			handleSubmenuEnter(
				details.trigger,
				details.reason === REASONS.listNavigation ? (details.event as KeyboardEvent) : undefined,
			);
		}
	}

	function getReturnElement() {
		return (
			parentReference?.reference ??
			(parent.virtualFocus ? parentStore.context.virtualFocusRef?.current : null) ??
			null
		);
	}

	const rootProps = $derived.by(() => {
		const {
			children: _children,
			value: _value,
			defaultValue: _defaultValue,
			onValueChange: _onValueChange,
			onValueCommit: _onValueCommit,
			filter: _filter,
			autoHighlight: _autoHighlight,
			locale: _locale,
			...otherProps
		} = props;
		return {
			...otherProps,
			virtualFocus: true,
			virtualFocusRef,
			allowEscape: !autoHighlight,
			resetOnPointerLeave: autoHighlight !== 'always',
			isSubmenu: true,
			disabled: parentDisabled || props.disabled,
			onOpenChange: handleOpenChange,
			children: content,
		};
	});
</script>

{#snippet content()}
	<MenuFilterSubmenuNavigation
		{parentStore}
		parentVirtualFocus={parent.virtualFocus}
		parentAllowEscape={parent.virtualFocus && parent.allowEscape}
		parentOrientation={parent.orientation}
		parentLoopFocus={parent.loopFocus}
		{getReturnElement}
		onSubmenuEnter={handleSubmenuEnter}
		onSubmenuExit={handleSubmenuExit}
	>
		<MenuFilterDropdown
			value={props.value}
			defaultValue={props.defaultValue}
			onValueChange={props.onValueChange}
			onValueCommit={props.onValueCommit}
			filter={props.filter}
			{autoHighlight}
			locale={props.locale}
		>
			{@render props.children?.()}
		</MenuFilterDropdown>
	</MenuFilterSubmenuNavigation>
{/snippet}

<MenuRootInternal props={rootProps as never} />
