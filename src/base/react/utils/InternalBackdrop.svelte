<!-- Svelte port of packages/react/src/utils/InternalBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { styleToString } from '../../../internal/merge-props.js';
	import { setRef, type RefLike } from '../../../internal/refs.js';

	let {
		cutout,
		refs,
		...otherProps
	}: HTMLAttributes<HTMLDivElement> & {
		cutout?: Element | null | undefined;
		refs?: ReadonlyArray<RefLike<HTMLDivElement> | null | undefined>;
	} = $props();

	const clipPath = $derived.by(() => {
		if (!cutout) {
			return undefined;
		}
		const rect = cutout.getBoundingClientRect();
		return `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${rect.left}px ${rect.top}px,${rect.left}px ${rect.bottom}px,${rect.right}px ${rect.bottom}px,${rect.right}px ${rect.top}px,${rect.left}px ${rect.top}px)`;
	});

	function attach(node: HTMLDivElement) {
		const cleanups = (refs ?? []).map((ref) => setRef(ref, node));
		return () => cleanups.forEach((cleanup) => cleanup());
	}
</script>

<!-- Ensures Floating UI's outside press detection runs, as it considers it an element that existed
     when the popup rendered. -->
<div
	{@attach attach}
	role="presentation"
	data-base-ui-inert=""
	{...otherProps}
	style={styleToString({
		position: 'fixed',
		inset: 0,
		userSelect: 'none',
		WebkitUserSelect: 'none',
		clipPath,
	})}
></div>
