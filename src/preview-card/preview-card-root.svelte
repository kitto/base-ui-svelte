<!--
	Ported from mui/base-ui packages/react/src/preview-card/root/PreviewCardRoot.tsx @ v1.9.0 (`PreviewCardRoot`).
	A root outside another preview card sets up its own floating tree.
-->
<script lang="ts" generics="Payload = unknown">
	import FloatingTree from '../base/react/floating-ui-react/components/FloatingTree.component.svelte';
	import PreviewCardRootInternal from '../base/react/preview-card/root/PreviewCardRootInternal.svelte';
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import type { PreviewCardRootProps } from './types.js';

	let props: PreviewCardRootProps<Payload> = $props();

	const isNested = usePreviewCardRootContext(true) !== undefined;
</script>

{#if isNested}
	<PreviewCardRootInternal {props} />
{:else}
	<FloatingTree>
		<PreviewCardRootInternal {props} />
	</FloatingTree>
{/if}
