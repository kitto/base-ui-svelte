// Ported from mui/base-ui packages/react/src/context-menu/root/ContextMenuRoot.non-mac.test.tsx @ v1.9.0
import { vi, expect, describe, beforeEach, it } from 'vitest';
import { createRenderer, fireEvent, screen, svelte, waitFor } from '../../utils/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async () => {
	const actual = await vi.importActual<typeof import('../../../src/base/utils/platform/index.js')>(
		'../../../src/base/utils/platform/index.js',
	);

	return {
		...actual,
		platform: {
			...actual.platform,
			os: { ...actual.platform.os, mac: false, apple: false },
		},
	};
});

describe('<ContextMenu.Root /> (non-Mac)', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render, clock } = createRenderer({
		clockOptions: {
			shouldAdvanceTime: true,
		},
	});

	describe('interactions', () => {
		clock.withFakeTimers();

		it('ignores context menu mouseup on non-Mac platforms', async () => {
			const onOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onOpenChange } = $props();</script>
					<ContextMenu.Root {onOpenChange}>
						<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner alignOffset={0}>
								<ContextMenu.Popup data-testid="context-popup">
									<ContextMenu.Item data-testid="context-item">Action</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				`,
				{ props: { onOpenChange } },
			);

			const trigger = screen.getByTestId('context-trigger');

			fireEvent.contextMenu(trigger, { clientX: 12, clientY: 12, button: 2 });

			await screen.findByTestId('context-popup');
			const item = screen.getByTestId('context-item');

			fireEvent.pointerMove(document.body, { clientX: 24, clientY: 24 });
			fireEvent.mouseUp(item, { button: 2, clientX: 24, clientY: 24 });

			await waitFor(() => {
				expect(screen.queryByTestId('context-popup')).not.toBe(null);
			});

			expect(onOpenChange.mock.calls.length).toBe(1);
		});
	});
});
