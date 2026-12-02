<!-- `Trigger` from Base UI's PreviewCardPositioner.test.tsx @ v1.9.0: a trigger rendered as a `<div>`. -->
<script lang="ts">
	import { PreviewCard } from '../../../../src/index.js';
	import type { PreviewCardTriggerProps } from '../../../../src/preview-card/types.js';

	let { ref = $bindable(null), ...props }: PreviewCardTriggerProps & { ref?: HTMLElement | null } =
		$props();
</script>

<PreviewCard.Trigger bind:ref {...props} render="div" />
