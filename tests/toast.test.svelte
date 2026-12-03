<script lang="ts">
	import { Toast, createToastManager } from '../src/toast/index.js';
	import ToastList from './toast-list.test.svelte';

	const toaster = createToastManager();

	function addToast(): void {
		const id = toaster.add({
			title: 'Saved',
			description: 'Your changes were saved.',
			timeout: 5000,
			actionProps: {
				children: 'Undo',
				onclick: () => {
					toaster.close(id);
				},
			},
		});
	}
</script>

<Toast.Provider toastManager={toaster}>
	<button type="button" data-testid="trigger" onclick={addToast}>Notify</button>
	<Toast.Portal>
		<Toast.Viewport data-testid="viewport">
			<ToastList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
