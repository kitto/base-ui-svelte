<!-- Svelte port of PreviewCardInteractions in packages/react/src/preview-card/root/PreviewCardRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload">
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { usePopupInteractionProps } from '../../utils/popups/popupStoreUtils.svelte.js';
	import type { PreviewCardStore } from '../store/PreviewCardStore.js';

	let { store }: { store: PreviewCardStore<Payload> } = $props();

	// svelte-ignore state_referenced_locally
	const floatingRootContext = store.useState('floatingRootContext');

	const dismiss = useDismiss(floatingRootContext);

	// `useDismiss` is not given an `enabled` option, so all three prop bags are always defined.
	// `dismiss.trigger` is the same object as `dismiss.reference`.
	// svelte-ignore state_referenced_locally
	usePopupInteractionProps(store, () => ({
		activeTriggerProps: dismiss.reference!,
		inactiveTriggerProps: dismiss.trigger!,
		popupProps: dismiss.floating!,
	}));
</script>
