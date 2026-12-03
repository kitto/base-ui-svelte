<script lang="ts">
	import { Tooltip } from '../src/index.js';

	let {
		openDelay = 0,
		closeDelay = 0,
	}: {
		openDelay?: number;
		closeDelay?: number;
	} = $props();
</script>

<!-- Base UI 1.9: the delays are Trigger props, and Viewport sits inside Popup. -->
<Tooltip.Provider timeout={400}>
	<Tooltip.Root>
		<Tooltip.Trigger data-testid="trigger" delay={openDelay} {closeDelay}>Hover me</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="popup">
					<Tooltip.Viewport data-testid="viewport">Tip content</Tooltip.Viewport>
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
