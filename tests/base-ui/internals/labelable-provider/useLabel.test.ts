// Ported from mui/base-ui packages/react/src/internals/labelable-provider/useLabel.test.tsx @ v1.9.0
import { describe, expect, it } from 'vitest';
import { act, createRenderer, screen, svelte, within } from '../../../utils/index.js';

describe('useLabel', () => {
	const { render } = createRenderer();

	describe.each(['Select.Label', 'Combobox.Label', 'Field.Label'])('%s', (labelType) => {
		// PENDING(select), PENDING(combobox): the Select and Combobox snapshots do not register their
		// trigger with Field or expose a label part yet.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip(`focuses the trigger without opening the popup in the document (${labelType})`, () => {});

		// PENDING(select), PENDING(combobox): as above.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip(`focuses the trigger in its shadow root without opening the popup (${labelType})`, () => {});
	});

	it('preserves native label activation inside a shadow root', async () => {
		const host = document.createElement('div');
		const shadowRoot = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const { user, unmount } = await render(
				svelte`
					<Field.Root>
						<Field.Label>Name</Field.Label>
						<Field.Control />
					</Field.Root>
				`,
				{ container },
			);

			try {
				const control = within(container).getByRole('textbox', { name: 'Name' });

				await user.click(within(container).getByText('Name'));

				expect(shadowRoot.activeElement).toBe(control);
			} finally {
				unmount();
			}
		} finally {
			host.remove();
		}
	});

	// PENDING(combobox): needs Combobox.Label at Base UI 1.9.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('focuses a control in the light DOM from a label in a shadow root', () => {});

	// PENDING(combobox): needs Combobox.Label at Base UI 1.9.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('focuses a control in an ancestor shadow root from a label in a nested shadow root', () => {});

	// PENDING(select): the Select snapshot does not register its trigger with Field yet.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('does not throw when a label is clicked in a detached React root', () => {});

	it('does not focus the control when a composed click originates inside a nested button', async () => {
		await render(svelte`
			<script lang="ts">
				import { useLabel } from '../../../../src/base/react/internals/labelable-provider/useLabel.svelte.js';

				const labelProps = useLabel(() => ({ fallbackControlId: 'control' }));

				function hostRef(host: HTMLSpanElement) {
					if (!host.shadowRoot) {
						const target = document.createElement('span');
						target.dataset.testid = 'shadow-target';
						host.attachShadow({ mode: 'open' }).appendChild(target);
					}
				}
			</script>
			<div {...labelProps()}>
				Label
				<button type="button">
					Action
					<span {@attach hostRef}></span>
				</button>
			</div>
			<input id="control" />
		`);

		const button = screen.getByRole('button');
		const target = button.querySelector('span')?.shadowRoot?.querySelector('span');
		const control = screen.getByRole('textbox');

		expect(target).not.toBeNull();

		await act(async () => {
			target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
		});

		expect(control).not.toHaveFocus();
	});
});
