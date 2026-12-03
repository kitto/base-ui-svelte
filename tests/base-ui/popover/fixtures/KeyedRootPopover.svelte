<!-- Svelte-only fixture: keyed Roots that share one `actionsRef`, the outgoing one outliving the
	replacement through an outro. -->
<script lang="ts">
	import { Popover } from '../../../../src/index.js';
	import type { PopoverRootActions } from '../../../../src/popover/index.js';

	let { actionsRef }: { actionsRef: { current: PopoverRootActions | null } } = $props();
	let phase = $state(0);
	const slowOut = () => ({ duration: 100 });
</script>

{#key phase}
	<div out:slowOut>
		<Popover.Root {actionsRef}>
			<Popover.Trigger>Trigger {phase + 1}</Popover.Trigger>
		</Popover.Root>
	</div>
{/key}
<button onclick={() => (phase += 1)}>Replace</button>
