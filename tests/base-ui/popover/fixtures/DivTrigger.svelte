<!-- `Trigger` from Base UI's PopoverPositioner.test.tsx @ v1.9.0: a trigger rendered as a `<div>`. -->
<script lang="ts">
	import { Popover } from '../../../../src/index.js';
	import type { PopoverTriggerProps } from '../../../../src/popover/types.js';

	let { ref = $bindable(null), ...props }: PopoverTriggerProps & { ref?: HTMLElement | null } =
		$props();
</script>

<Popover.Trigger bind:ref {...props} render="div" nativeButton={false} />
