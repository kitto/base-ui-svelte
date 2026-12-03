<!-- `Demo` from Base UI's "preserves real trigger registration" test in MenuRoot.triggerless.test.tsx. -->
<script lang="ts">
	import type { Mock } from 'vitest';
	import { Menu } from '../../../../src/index.js';
	import { useIsoLayoutEffect } from '../../../../src/base/utils/useIsoLayoutEffect.svelte.js';
	import CaptureTriggerIds from './CaptureTriggerIds.svelte';
	import TriggerlessPopup from './TriggerlessPopup.svelte';

	let {
		initialTrigger,
		changed,
		registered,
		rootIds,
	}: {
		initialTrigger: boolean;
		changed: Mock;
		registered: Mock;
		rootIds: Mock;
	} = $props();

	// svelte-ignore state_referenced_locally
	let hasTrigger = $state(initialTrigger);

	useIsoLayoutEffect(
		() => {
			if (hasTrigger) {
				const [store, nodeId, parentNodeId] = registered.mock.lastCall!;
				rootIds(
					store.select('floatingNodeId'),
					nodeId,
					store.select('floatingParentNodeId'),
					parentNodeId,
				);
			}
		},
		() => [hasTrigger],
	);
</script>

<Menu.Root defaultOpen modal={false} onOpenChange={changed}>
	{#if hasTrigger}
		<Menu.Trigger>Options</Menu.Trigger>
		<CaptureTriggerIds {registered} />
	{/if}
	<TriggerlessPopup>
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger
				openOnHover={false}
				onkeydown={(event: KeyboardEvent) => {
					if (event.key === 'F2') {
						hasTrigger = true;
					}
				}}
			>
				More
			</Menu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item>Nested</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	</TriggerlessPopup>
</Menu.Root>
