<!-- Ported from mui/base-ui packages/react/src/toast/provider/ToastProvider.tsx @ v1.9.0 -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { ToastStore } from '../base/react/toast/store.js';
	import { setToastProviderContext } from '../base/react/toast/provider/ToastProviderContext.svelte.js';
	import type { ToastProviderProps } from './types.js';

	let { children, timeout = 5000, limit = 3, toastManager }: ToastProviderProps = $props();

	const store = untrack(
		() =>
			new ToastStore({
				timeout,
				limit,
				viewport: null,
				toasts: [],
				hovering: false,
				focused: false,
				isWindowFocused: true,
				prevFocusElement: null,
			}),
	);

	onMount(store.disposeEffect);

	$effect(() => {
		const manager = toastManager;
		if (!manager) {
			return undefined;
		}

		return untrack(() =>
			manager[' subscribe'](({ action, options }) => {
				const id = options.id;

				if (action === 'promise' && options.promise) {
					store.promiseToast(options.promise, options);
				} else if (action === 'update' && id) {
					store.updateToast(id, options.updates);
				} else if (action === 'close') {
					store.closeToast(id);
				} else {
					store.addToast(options);
				}
			}),
		);
	});

	// `limit` needs custom syncing because changing it must also recompute each
	// toast's `limited` flag; `useSyncedValues` would only update the raw value.
	// Svelte: a pre effect, so the sync lands before descendant layout effects (`$effect`), as
	// Base UI's synchronizer sibling renders before `children`.
	$effect.pre(() => {
		const nextTimeout = timeout;
		const nextLimit = limit;
		untrack(() => store.syncProviderProps(nextTimeout, nextLimit));
	});

	setToastProviderContext(store);
</script>

{@render children?.()}
