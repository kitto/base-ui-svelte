<!-- Ported from mui/base-ui packages/react/src/drawer/root/DrawerRoot.tsx (DrawerProviderReporter) @ v1.9.0 -->
<script lang="ts">
	import { addEventListener } from '../../../utils/addEventListener.js';
	import { NOOP } from '../../../utils/empty.js';
	import { ownerWindow } from '../../../utils/owner.js';
	import { platform } from '../../../utils/platform/index.js';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
	import { useDrawerProviderContext } from '../provider/DrawerProviderContext.svelte.js';

	const providerContext = useDrawerProviderContext();
	const store = useDialogRootContext(false);
	const setDrawerOpen = providerContext?.setDrawerOpen;
	const removeDrawer = providerContext?.removeDrawer;

	const open = $derived(store.useState('open'));
	const nestedOpenDialogCount = $derived(store.useState('nestedOpenDialogCount'));
	const popupElement = $derived(store.useState('popupElement'));

	const isTopmost = $derived(nestedOpenDialogCount === 0);

	useIsoLayoutEffect(
		() => {
			if (!removeDrawer) {
				return undefined;
			}

			return () => {
				removeDrawer(store);
			};
		},
		() => [removeDrawer, store],
	);

	useIsoLayoutEffect(
		() => {
			setDrawerOpen?.(store, open);
		},
		() => [open, setDrawerOpen, store],
	);

	useIsoLayoutEffect(
		() => {
			// CloseWatcher enables the Android back gesture (Chromium-only).
			// Keep this Android-only for now to avoid interfering with Escape/nesting semantics on desktop due to `useDismiss`.
			if (!open || !isTopmost || !platform.os.android) {
				return undefined;
			}

			const win = ownerWindow(popupElement);

			const CloseWatcherCtor = (win as Window & { CloseWatcher?: (new () => any) | undefined })
				.CloseWatcher;
			if (!CloseWatcherCtor) {
				return undefined;
			}

			function handleCancel(event: Event) {
				if (!store.select('open')) {
					return;
				}

				const eventDetails: Parameters<typeof store.setOpen>[1] = createChangeEventDetails(
					REASONS.closeWatcher,
					event,
				);

				if (!event.cancelable) {
					// The browser lets only one close request per user activation be prevented; any further
					// request closes the drawer regardless, like a native `<dialog>`.
					eventDetails.cancel = NOOP;
				}

				store.setOpen(false, eventDetails);

				if (eventDetails.isCanceled) {
					// Keeps this watcher active for the next close request.
					event.preventDefault();
				}
			}

			const closeWatcher = new CloseWatcherCtor();
			// The browser destroys the watcher before `close` fires, so the request is handled from
			// `cancel`, where it can still be prevented.
			const unsubscribe = addEventListener(closeWatcher, 'cancel', handleCancel);

			return () => {
				unsubscribe();
				closeWatcher.destroy();
			};
		},
		() => [store, isTopmost, open, popupElement],
	);
</script>
