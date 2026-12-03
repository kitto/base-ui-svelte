<!-- Svelte-only fixture: a keyed Title and Description with stable ids whose outgoing branch
	outlives the replacement through an outro. -->
<script lang="ts">
	import { Popover } from '../../../../src/index.js';

	let phase = $state(0);
	const slowOut = () => ({ duration: 100 });
</script>

<Popover.Root open>
	<Popover.Trigger>Trigger</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				{#key phase}
					<div out:slowOut>
						<Popover.Title id="title">Title {phase + 1}</Popover.Title>
						<Popover.Description id="description">Description {phase + 1}</Popover.Description>
					</div>
				{/key}
				<button onclick={() => (phase += 1)}>Change labels</button>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
