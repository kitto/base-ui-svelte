<!-- Ported from mui/base-ui packages/react/src/toast/utils/test-utils.tsx @ v1.9.0 (List) -->
<script lang="ts">
	import { Toast } from '../../../../src/index.js';

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toastItem (toastItem.id)}
	<Toast.Root toast={toastItem} data-testid="root">
		<Toast.Title data-testid="title" />
		<Toast.Description data-testid="description" />
		<Toast.Close aria-label="close-press" />
		<Toast.Action data-testid="action" />
	</Toast.Root>
{/each}
