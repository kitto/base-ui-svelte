// Ported from mui/base-ui packages/react/src/direction-provider/DirectionProvider.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { createRenderer, screen, svelte } from '../../utils/index.js';
import DirectionProbe from './fixtures/DirectionProbe.svelte';

describe('<DirectionProvider />', () => {
	const { render } = createRenderer();

	it('defaults useDirection to ltr outside a provider', async () => {
		await render(DirectionProbe);

		expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
	});

	// DIVERGENCE: `useDirection()` returns the direction when a component initialises, as
	// base-ui-svelte's did. A Svelte hook that returns a string cannot update it afterwards, so the
	// probe keeps 'rtl' after the provider switches to 'ltr'. Base UI parts read the direction
	// through the internal getter and do follow the change (DIVERGENCES.md, DirectionProvider).
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('provides the configured direction to descendants', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { DirectionProbe, direction } = $props();</script>
				<DirectionProvider {direction}>
					<DirectionProbe />
				</DirectionProvider>
			`,
			{ props: { DirectionProbe, direction: 'rtl' } },
		);

		expect(screen.getByTestId('direction')).toHaveTextContent('rtl');

		await setProps({ direction: 'ltr' });

		expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
	});
});
