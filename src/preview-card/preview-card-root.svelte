<!--
	Ported from mui/base-ui packages/react/src/preview-card/root/PreviewCardRoot.tsx @ v1.9.0 (`PreviewCardRoot`).
	A root outside another preview card sets up its own floating tree.
-->
<script lang="ts" generics="Payload = unknown">
	import { withBindableOpen } from '../internal/bindable-open.js';
	import FloatingTree from '../base/react/floating-ui-react/components/FloatingTree.component.svelte';
	import PreviewCardRootInternal from '../base/react/preview-card/root/PreviewCardRootInternal.svelte';
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import type { PreviewCardRootProps } from './types.js';

	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: PreviewCardRootProps<Payload> = $props();
	const rootProps = $derived(
		withBindableOpen<PreviewCardRootProps<Payload>>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);

	const isNested = usePreviewCardRootContext(true) !== undefined;
</script>

{#if isNested}
	<PreviewCardRootInternal props={rootProps} />
{:else}
	<FloatingTree>
		<PreviewCardRootInternal props={rootProps} />
	</FloatingTree>
{/if}
