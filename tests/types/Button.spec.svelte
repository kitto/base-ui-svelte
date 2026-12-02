<!--
	Ported from mui/base-ui packages/react/src/button/Button.spec.tsx @ v1.9.0. Checked by
	`pnpm check`; never rendered. A JSX `render` element becomes a tag name or a snippet.
-->
<script lang="ts">
	import { Button } from '../../src/index.js';
</script>

<Button />
<Button type="submit" form="form-id" name="action" />

<Button nativeButton={false} render="span" />
<Button nativeButton={false}>
	{#snippet render({ children, ...props })}
		<div {...props}>{@render children?.()}</div>
	{/snippet}
</Button>
<Button nativeButton={false} disabled render="span" />

<Button nativeButton={false} type="submit" />
