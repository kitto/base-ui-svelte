<!--
	Ported from the DialogOpenChangeSpy fixture in mui/base-ui
	packages/react/src/dialog/root/DialogRoot.test.tsx @ v1.9.0.
-->
<script lang="ts">
	import { useDialogRootContext } from '../../../../src/base/react/dialog/root/DialogRootContext.svelte.js';

	let {
		onOpenChange,
	}: { onOpenChange: (details: { open: boolean; reason: string | null | undefined }) => void } =
		$props();

	const store = useDialogRootContext();
	const floatingRootContext = $derived(store.useState('floatingRootContext'));

	$effect(() => {
		const context = floatingRootContext;
		const callback = onOpenChange;
		function handleOpenChange(details: { open: boolean; reason: string | null | undefined }) {
			callback(details);
		}

		context.context.events.on('openchange', handleOpenChange);
		return () => {
			context.context.events.off('openchange', handleOpenChange);
		};
	});
</script>
