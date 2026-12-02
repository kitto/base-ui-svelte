<!-- Ported from MenubarContent in mui/base-ui packages/react/src/menubar/Menubar.tsx @ v1.9.0 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import FloatingNode from '../floating-ui-react/components/FloatingNode.svelte';
	import {
		useFloatingNodeId,
		useFloatingTree,
	} from '../floating-ui-react/components/FloatingTree.svelte.js';
	import { REASONS } from '../internals/reasons.js';
	import type { MenuOpenEventDetails } from '../menu/utils/types.js';
	import { useMenubarContext } from './MenubarContext.svelte.js';

	let { children }: { children?: Snippet } = $props();

	const uid = $props.id();
	const nodeId = useFloatingNodeId(undefined, `${uid}-node`);
	const { events: menuEvents } = useFloatingTree()!;
	const rootContext = useMenubarContext();

	$effect(() => {
		function onSubmenuOpenChange(details: MenuOpenEventDetails) {
			if (!details.nodeId || details.parentNodeId !== nodeId) {
				return;
			}

			if (details.open) {
				if (!rootContext.hasSubmenuOpen) {
					rootContext.setHasSubmenuOpen(true);
				}
			} else if (
				details.reason !== REASONS.siblingOpen &&
				details.reason !== REASONS.listNavigation
			) {
				rootContext.setHasSubmenuOpen(false);
			}
		}

		menuEvents.on('menuopenchange', onSubmenuOpenChange);

		return () => {
			menuEvents.off('menuopenchange', onSubmenuOpenChange);
		};
	});
</script>

<FloatingNode id={nodeId}>{@render children?.()}</FloatingNode>
