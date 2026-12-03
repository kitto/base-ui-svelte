<!-- Stands in for Base UI's `OptionalToolbarConsumer` in ToolbarRoot.test.tsx. -->
<script lang="ts">
	import { useToolbarRootContext } from '../../../../src/base/react/toolbar/root/ToolbarRootContext.svelte.js';

	const context = useToolbarRootContext(true);
</script>

<span>{context?.orientation ?? 'outside'}</span>
