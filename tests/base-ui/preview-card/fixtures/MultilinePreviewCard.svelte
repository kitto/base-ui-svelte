<!--
	The multiline-trigger preview card that Base UI's PreviewCardPositioner.test.tsx @ v1.9.0 writes
	inline in most of its multiline tests.
-->
<script lang="ts">
	import { PreviewCard } from '../../../../src/index.js';
	import type { PreviewCardPositionerProps } from '../../../../src/preview-card/types.js';

	let {
		wrapperStyle,
		triggerStyle,
		delay = 0,
		closeDelay,
		open,
		side = 'bottom',
		sideOffset = 5,
		popupHeight = 40,
	}: {
		wrapperStyle: string;
		triggerStyle: string;
		delay?: number;
		closeDelay?: number;
		open?: boolean;
		side?: PreviewCardPositionerProps['side'];
		sideOffset?: PreviewCardPositionerProps['sideOffset'];
		popupHeight?: number;
	} = $props();
</script>

<div style={wrapperStyle}>
	<PreviewCard.Root {open}>
		<PreviewCard.Trigger {delay} {closeDelay} data-testid="trigger" style={triggerStyle}>
			This is a long text that will wrap across multiple lines in the trigger element
		</PreviewCard.Trigger>
		<PreviewCard.Portal>
			<PreviewCard.Positioner data-testid="positioner" {side} {sideOffset}>
				<PreviewCard.Popup data-testid="popup" style={{ width: 80, height: popupHeight }}>
					Preview Content
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
