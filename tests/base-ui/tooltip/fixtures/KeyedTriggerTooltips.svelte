<!-- Svelte-only fixture: an open tooltip whose keyed Trigger (same id, so the replacement is the
	opener too) is replaced while the outgoing one plays an outro, beside a second tooltip in the same delay group. -->
<script lang="ts">
	import { Tooltip } from '../../../../src/index.js';

	let { phase = 0 }: { phase?: number } = $props();
	const slowOut = () => ({ duration: 100 });
</script>

<Tooltip.Provider delay={500}>
	<Tooltip.Root defaultOpen>
		{#key phase}
			<span out:slowOut><Tooltip.Trigger id="trigger-a">A {phase}</Tooltip.Trigger></span>
		{/key}
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup>Content A</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
	<Tooltip.Root>
		<Tooltip.Trigger>B</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup>Content B</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
