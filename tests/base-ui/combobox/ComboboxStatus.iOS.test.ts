// Ported from mui/base-ui packages/react/src/combobox/status/ComboboxStatus.iOS.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, screen, svelte } from '../../utils/index.js';
import { INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY } from '../../../src/base/react/internals/useInitialLiveRegionTextMutation.svelte.js';

vi.mock('../../../src/base/utils/platform/index.js', async () => {
	const actual = await vi.importActual<typeof import('../../../src/base/utils/platform/index.js')>(
		'../../../src/base/utils/platform/index.js',
	);

	return {
		...actual,
		platform: {
			...actual.platform,
			os: { ...actual.platform.os, ios: true, apple: true },
		},
	};
});

describe('<Combobox.Status /> iOS', () => {
	const { render, clock } = createRenderer();

	clock.withFakeTimers();

	it('skips the initial text mutation', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Status data-testid="status">Searching…</Combobox.Status>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.getByRole('status')).toBe(screen.getByTestId('status'));
		expect(screen.getByTestId('status').textContent).toBe('Searching…');

		await clock.tick(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

		expect(screen.getByTestId('status').textContent).toBe('Searching…');
	});
});
