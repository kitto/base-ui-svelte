<!-- Ported from mui/base-ui packages/react/src/dialog/popup/DialogPopup.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingFocusManager from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { useDialogPortalContext } from '../base/react/dialog/portal/DialogPortalContext.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { COMPOSITE_KEYS } from '../base/react/internals/composite/composite.js';
	import {
		FOCUSABLE_POPUP_PROPS,
		createDefaultInitialFocus,
	} from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import * as DialogPopupCssVars from '../base/react/dialog/popup/DialogPopupCssVars.js';
	import { dialogStateAttributesMapping } from '../base/react/dialog/utils/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogPopupProps, DialogPopupState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		finalFocus,
		initialFocus,
		children,
		...elementProps
	}: DialogPopupProps = $props();

	const store = useDialogRootContext();

	const descriptionElementId = $derived(store.useState('descriptionElementId'));
	const disablePointerDismissal = $derived(store.useState('disablePointerDismissal'));
	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const rootPopupProps = $derived(store.useState('popupProps'));
	const modal = $derived(store.useState('modal'));
	const mounted = $derived(store.useState('mounted'));
	const nested = $derived(store.useState('nested'));
	const nestedOpenDialogCount = $derived(store.useState('nestedOpenDialogCount'));
	const open = $derived(store.useState('open'));
	const openMethod = $derived(store.useState('openMethod'));
	const titleElementId = $derived(store.useState('titleElementId'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const role = $derived(store.useState('role'));
	const floatingId = $derived(floatingRootContext.useState('floatingId'));

	useDialogPortalContext();

	useOpenChangeComplete(() => ({
		open,
		ref: store.context.popupRef,
		onComplete() {
			if (store.select('open')) {
				store.context.onOpenChangeComplete?.(true);
			}
		},
	}));

	const resolvedInitialFocus = $derived(
		initialFocus === undefined ? createDefaultInitialFocus(store.context.popupRef) : initialFocus,
	);

	const nestedDialogOpen = $derived(nestedOpenDialogCount > 0);

	const setPopupElement = store.useStateSetter('popupElement');

	const state: DialogPopupState = $derived({
		open,
		nested,
		transitionStatus,
		nestedDialogOpen,
	});
</script>

<FloatingFocusManager
	context={floatingRootContext}
	openInteractionType={openMethod}
	disabled={!mounted}
	closeOnFocusOut={!disablePointerDismissal}
	initialFocus={resolvedInitialFocus}
	returnFocus={finalFocus}
	modal={modal !== false}
	restoreFocus="popup"
>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[store.context.popupRef, setPopupElement]}
		stateAttributesMapping={dialogStateAttributesMapping}
		props={mergeProps(
			rootPopupProps,
			{
				id: floatingId,
				'aria-labelledby': titleElementId,
				'aria-describedby': descriptionElementId,
				role,
				...FOCUSABLE_POPUP_PROPS,
				hidden: !mounted,
				onkeydown(event: KeyboardEvent) {
					if (COMPOSITE_KEYS.has(event.key)) {
						event.stopPropagation();
					}
				},
				style: {
					[DialogPopupCssVars.nestedDialogs]: nestedOpenDialogCount,
				},
			},
			elementProps,
		)}
		{children}
	/>
</FloatingFocusManager>
