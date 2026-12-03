<script lang="ts">
	import { PreviewCard } from '../src/preview-card/index.js';
</script>

<!-- Base UI 1.9: the delays are Trigger props. -->
<PreviewCard.Root>
	<PreviewCard.Trigger href="#preview" data-testid="trigger" delay={0} closeDelay={0}>
		Preview
	</PreviewCard.Trigger>
	<PreviewCard.Portal>
		<PreviewCard.Positioner>
			<PreviewCard.Popup data-testid="popup">
				<PreviewCard.Viewport>Card content</PreviewCard.Viewport>
			</PreviewCard.Popup>
		</PreviewCard.Positioner>
	</PreviewCard.Portal>
</PreviewCard.Root>
