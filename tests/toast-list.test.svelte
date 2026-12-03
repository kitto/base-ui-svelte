<script lang="ts">
	import { Toast } from '../src/toast/index.js';

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} data-testid="toast">
		<Toast.Content data-testid="content">
			<Toast.Title data-testid="title" />
			<Toast.Description data-testid="description" />
			<Toast.Action data-testid="action" />
			<Toast.Close data-testid="close" />
		</Toast.Content>
	</Toast.Root>
{/each}
