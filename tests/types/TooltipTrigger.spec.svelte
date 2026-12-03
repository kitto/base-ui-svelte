<!--
	Ported from mui/base-ui packages/react/src/tooltip/trigger/TooltipTrigger.spec.tsx @ v1.9.0.
	Checked by `pnpm check`; never rendered. A JSX `render` callback becomes a snippet; `props: any`
	would error under svelte-check as well.
-->
<script lang="ts">
	import { Tooltip } from '../../src/index.js';
</script>

<Tooltip.Trigger>
	{#snippet render({ children, ...props })}
		<button type="button" {...props}>{@render children?.()}</button>
	{/snippet}
</Tooltip.Trigger>
<Tooltip.Trigger>
	{#snippet render({ children: _children, ...props })}
		<input {...props} />
	{/snippet}
</Tooltip.Trigger>
