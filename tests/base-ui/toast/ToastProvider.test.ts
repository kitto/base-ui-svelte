// Ported from mui/base-ui packages/react/src/toast/provider/ToastProvider.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { flushMicrotasks } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';

describe('<Toast.Provider />', () => {
	const { clock, render } = createRenderer();

	clock.withFakeTimers();

	it('syncs a changed timeout before descendant layout effects', async () => {
		const onClose = vi.fn();

		const AddToastInLayoutEffect = svelte`
    	<script lang="ts">
		import { Toast } from '../../../src/index.js';
    		import { useIsoLayoutEffect } from '../../../src/base/utils/useIsoLayoutEffect.svelte.js';
    		let { onClose, ...props } = $props();
    		const { add } = Toast.useToastManager();
    		useIsoLayoutEffect(() => {
    		if (props.active) {
    		add({ id: 'toast', title: 'Toast', onClose });
    		}
    		}, () => [add, props.active]);
    	</script>

    `;

		const App = svelte`
    	<script lang="ts">
    		let { AddToastInLayoutEffect, onClose, ...props } = $props();
    	</script>
    	<Toast.Provider timeout={props.timeout}>
    		<AddToastInLayoutEffect active={props.addToast} {onClose} />
    	</Toast.Provider>
    `;

		const { setProps } = await render(App, {
			props: { timeout: 5000, addToast: false, AddToastInLayoutEffect, onClose },
		});

		await setProps({ timeout: 1000, addToast: true });

		await clock.tick(999);
		await flushMicrotasks();
		expect(onClose).not.toHaveBeenCalled();

		await clock.tick(2);
		await flushMicrotasks();
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('syncs a changed limit before descendant layout effects', async () => {
		const observeToasts = vi.fn();

		const AddToastsInLayoutEffect = svelte`
    	<script lang="ts">
		import { Toast } from '../../../src/index.js';
    		import { useIsoLayoutEffect } from '../../../src/base/utils/useIsoLayoutEffect.svelte.js';
    		let { ...props } = $props();
    		const { add } = Toast.useToastManager();
    		useIsoLayoutEffect(() => {
    		if (props.active) {
    		add({ id: 'first', title: 'First', timeout: 0 });
    		add({ id: 'second', title: 'Second', timeout: 0 });
    		}
    		}, () => [add, props.active]);
    	</script>

    `;

		const ObserveToastsInLayoutEffect = svelte`
    	<script lang="ts">
    		import { useToastProviderContext } from '../../../src/base/react/toast/provider/ToastProviderContext.svelte.js';
    		import { useIsoLayoutEffect } from '../../../src/base/utils/useIsoLayoutEffect.svelte.js';
    		let { observeToasts, ...props } = $props();
    		const store = useToastProviderContext();
    		useIsoLayoutEffect(() => {
    		if (props.active) {
    		observeToasts(
    		store.getSnapshot().toasts.map((toast) => ({
    		id: toast.id,
    		limited: toast.limited,
    		})),
    		);
    		}
    		}, () => [props.active, store]);
    	</script>

    `;

		const App = svelte`
    	<script lang="ts">
    		let { AddToastsInLayoutEffect, ObserveToastsInLayoutEffect, observeToasts, ...props } = $props();
    	</script>
    	<Toast.Provider limit={props.limit}>
    		<AddToastsInLayoutEffect active={props.runEffects} />
    		<ObserveToastsInLayoutEffect active={props.runEffects} {observeToasts} />
    	</Toast.Provider>
    `;

		const { setProps } = await render(App, {
			props: {
				limit: 3,
				runEffects: false,
				AddToastsInLayoutEffect,
				ObserveToastsInLayoutEffect,
				observeToasts,
			},
		});

		await setProps({ limit: 1, runEffects: true });

		expect(observeToasts).toHaveBeenCalledWith([
			{ id: 'second', limited: false },
			{ id: 'first', limited: true },
		]);
	});

	// DIVERGENCE: needs React transitions and Suspense (an abandoned render). Svelte has no render
	// that can be thrown away after effects are scheduled, so there is nothing to port.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('does not sync provider props from an abandoned render', () => {});
});
