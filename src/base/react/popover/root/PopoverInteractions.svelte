<!-- Svelte port of PopoverInteractions in packages/react/src/popover/root/PopoverRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload">
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { usePopupInteractionProps } from '../../utils/popups/popupStoreUtils.svelte.js';
	import type { PopoverStore } from '../store/PopoverStore.js';

	let {
		store,
		modal,
	}: {
		store: PopoverStore<Payload>;
		modal: boolean | 'trap-focus';
	} = $props();

	// svelte-ignore state_referenced_locally
	const floatingRootContext = store.useState('floatingRootContext');

	const dismiss = useDismiss(floatingRootContext, () => ({
		outsidePressEvent: {
			// Ensure `aria-hidden` on outside elements is removed immediately
			// on outside press when trapping focus.
			mouse: modal === 'trap-focus' ? 'sloppy' : 'intentional',
			touch: 'sloppy',
		},
	}));

	// `useDismiss` is not given an `enabled` option, so it always returns both prop bags.
	// `dismiss.trigger` is always the same object as `dismiss.reference`.
	// PopoverPopup already spreads `FOCUSABLE_POPUP_PROPS` directly, so the popup
	// props only need to carry the dismiss handlers.
	// svelte-ignore state_referenced_locally
	usePopupInteractionProps(store, () => ({
		activeTriggerProps: dismiss.reference!,
		inactiveTriggerProps: dismiss.reference!,
		popupProps: dismiss.floating!,
	}));
</script>
