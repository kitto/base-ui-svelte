<!--
	Ported from mui/base-ui packages/react/src/preview-card/trigger/PreviewCardTrigger.spec.tsx @ v1.9.0.
	Checked by `pnpm check`; never rendered. A JSX `render` callback becomes a snippet.
-->
<script lang="ts">
	import { PreviewCard } from '../../src/index.js';
</script>

<!--
	`PreviewCard.Trigger` exposes the native `<a>` props in its `render` callback.
	DIVERGENCE: render snippet props are typed loosely (DIVERGENCES.md, All modules), so Base UI's
	`expectType<string | undefined, typeof props.href>` check cannot hold. The spread onto `<a>` is kept.
-->
<PreviewCard.Trigger>
	{#snippet render({ children, ...props })}
		<a {...props}>{@render children?.()}</a>
	{/snippet}
</PreviewCard.Trigger>
