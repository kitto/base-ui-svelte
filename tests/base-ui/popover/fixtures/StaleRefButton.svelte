<!--
	Stands in for Base UI's `StaleRefButton` test component: a button that keeps the ref it was first
	given, the way ref mergers like `@rc-component/util`'s `useComposeRef` retain the first callback.
	Here the ref arrives as an attachment in the spread props, so the component keeps the attachments
	from its first props and drops any later ones. `nodeKey` swaps the host node.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	let { nodeKey, children, ...props }: Record<string | symbol, any> = $props();

	const isAttachment = (key: symbol) => key.description === '@attach';
	const staleAttachments: Attachment<HTMLButtonElement>[] = untrack(() =>
		Object.getOwnPropertySymbols(props)
			.filter(isAttachment)
			.map((key) => props[key]),
	);
	// `Object.entries` leaves out symbol keys, which drops the live attachments.
	const liveProps = $derived(Object.fromEntries(Object.entries(props)));

	function attachStale(node: HTMLButtonElement) {
		const cleanups = staleAttachments.map((attachment) => attachment(node));
		return () => {
			for (const cleanup of cleanups) cleanup?.();
		};
	}
</script>

{#key nodeKey}
	<button {...liveProps} {@attach attachStale}>{@render children?.()}</button>
{/key}
