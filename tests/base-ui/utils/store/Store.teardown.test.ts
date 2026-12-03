// Port-specific: no Base UI counterpart. Svelte effect teardowns read state as it was before the
// write that caused them; store writes made there must still build on the latest state.
import { expect, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../../utils/index.js';
import { Store } from '../../../../src/base/utils/store/Store.svelte.js';

describe('Store writes from effect teardowns', () => {
	const { render } = createRenderer();

	it('does not write a stale snapshot back over newer state', async () => {
		const store = Store.create({ mounted: true, element: 'popup' as string | null });

		const Test = svelte`
			<script lang="ts">
				let { store }: { store: any } = $props();
				const mounted = $derived(store.state.mounted);
			</script>
			{#if mounted}
				<div {@attach () => () => store.set('element', null)}></div>
			{/if}
		`;

		await render(Test, { props: { store } });
		store.set('mounted', false);
		await Promise.resolve();

		expect(store.state).toEqual({ mounted: false, element: null });
		expect(store.getSnapshot()).toEqual({ mounted: false, element: null });
	});
});
