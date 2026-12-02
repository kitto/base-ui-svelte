<!-- The controlled `App` wrapper from Base UI's TooltipRoot.test.tsx "controlled open" tests. -->
<script lang="ts">
	import TestTooltip from './TestTooltip.svelte';

	let {
		mode,
		handleChange,
	}: {
		mode: 'contained' | 'detached' | 'multiple';
		handleChange: (open: boolean) => void;
	} = $props();

	let open = $state(false);
</script>

<TestTooltip
	{mode}
	rootProps={{
		open,
		onOpenChange: (nextOpen: boolean) => {
			handleChange(open);
			open = nextOpen;
		},
	}}
/>
