<!-- Svelte port of TooltipInteractions in packages/react/src/tooltip/root/TooltipRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload">
	import { EMPTY_OBJECT } from '../../../utils/empty.js';
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { useClientPoint } from '../../floating-ui-react/hooks/useClientPoint.svelte.js';
	import { usePopupInteractionProps } from '../../utils/popups/popupStoreUtils.svelte.js';
	import { mergeProps } from '../../../../internal/merge-props.js';
	import type { TooltipStore } from '../store/TooltipStore.js';

	let {
		store,
		disabled,
		trackCursorAxis,
	}: {
		store: TooltipStore<Payload>;
		disabled: boolean;
		trackCursorAxis: 'none' | 'x' | 'y' | 'both';
	} = $props();

	// svelte-ignore state_referenced_locally
	const floatingRootContext = store.useState('floatingRootContext');

	const dismiss = useDismiss(floatingRootContext, () => ({
		enabled: !disabled,
		referencePress: () => store.select('closeOnClick'),
	}));
	const clientPoint = useClientPoint(floatingRootContext, () => ({
		enabled: !disabled && trackCursorAxis !== 'none',
		axis: trackCursorAxis === 'none' ? undefined : trackCursorAxis,
	}));

	// Both hooks return `trigger: reference` (same object identity), so the active and
	// inactive trigger props can never differ. `useClientPoint` has no floating-side props.
	const triggerProps = $derived(mergeProps(clientPoint.reference, dismiss.reference));

	// svelte-ignore state_referenced_locally
	usePopupInteractionProps(store, () => ({
		activeTriggerProps: triggerProps,
		inactiveTriggerProps: triggerProps,
		popupProps: dismiss.floating ?? EMPTY_OBJECT,
	}));
</script>
