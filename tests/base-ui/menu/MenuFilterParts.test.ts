// Ported from mui/base-ui packages/react/src/menu/filter-root/MenuFilterParts.test.tsx @ v1.9.0
// Svelte: each `describeConformance` call takes a wrapper that places the part where Base UI's
// `render` helpers put the element.
import { expect, vi, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

const InPopup = svelte`
	<script lang="ts">
		let { Part, partProps, ref = $bindable(), filterProps = {}, withInput = true } = $props();
	</script>
	<Menu.FilterProvider {...filterProps}>
		<Menu.Root open>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						{#if withInput}<Menu.Input aria-label="Filter" />{/if}
						<Part {...partProps} bind:ref />
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
`;

const InPopupWithoutInput = svelte`
	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
	<Menu.FilterProvider>
		<Menu.Root open>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Part {...partProps} bind:ref />
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
`;

const InPopupWithQuery = svelte`
	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
	<Menu.FilterProvider defaultValue="query">
		<Menu.Root open>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter" />
						<Part {...partProps} bind:ref />
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
`;

const InList = svelte`
	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
	<Menu.FilterProvider>
		<Menu.Root open>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter" />
						<Menu.List><Part {...partProps} bind:ref /></Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
`;

describe('Menu filter parts conformance', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Trigger, () => ({
		refInstanceof: window.HTMLButtonElement,
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider><Menu.Root><Part {...partProps} bind:ref /></Menu.Root></Menu.FilterProvider>
		`,
	}));

	describeConformance(Menu.Input, () => ({
		refInstanceof: window.HTMLInputElement,
		render,
		wrapper: InPopupWithoutInput,
	}));

	describeConformance(Menu.Clear, () => ({
		refInstanceof: window.HTMLButtonElement,
		button: true,
		render,
		wrapper: InPopupWithQuery,
	}));

	it('excludes Clear from the tab order and accessibility tree', async () => {
		await render(svelte`
			<Menu.FilterProvider defaultValue="query">
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
								<Menu.Clear aria-label="Clear filter" />
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`);

		const clear = screen.getByLabelText('Clear filter');
		expect(clear).toHaveAttribute('tabindex', '-1');
		expect(clear).toHaveAttribute('aria-hidden', 'true');
		expect(screen.queryByRole('button', { name: 'Clear filter' })).toBe(null);
	});

	describeConformance(Menu.Empty, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: InPopup,
	}));

	describeConformance(Menu.List, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: InPopup,
	}));

	describeConformance(Menu.Popup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Part {...partProps} bind:ref><Menu.Input aria-label="Filter" /></Part>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`,
	}));

	describeConformance(Menu.Item, () => ({
		refInstanceof: window.HTMLDivElement,
		button: true,
		render,
		wrapper: InList,
	}));

	describeConformance(Menu.LinkItem, () => ({
		refInstanceof: window.HTMLAnchorElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
								<Menu.List><Part href="#" {...partProps} bind:ref /></Menu.List>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`,
	}));

	describeConformance(Menu.CheckboxItem, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: InList,
	}));

	describeConformance(Menu.RadioGroup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
								<Menu.List>
									<Part {...partProps} bind:ref><Menu.RadioItem value="value" /></Part>
								</Menu.List>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`,
	}));

	describeConformance(Menu.RadioItem, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
								<Menu.List>
									<Menu.RadioGroup defaultValue="value">
										<Part value="value" {...partProps} bind:ref />
									</Menu.RadioGroup>
								</Menu.List>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`,
	}));

	describeConformance(Menu.Group, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: InList,
	}));

	describeConformance(Menu.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: InPopup,
	}));

	describeConformance(Menu.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Portal>
						<Part {...partProps} bind:ref />
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`,
	}));

	describeConformance(Menu.Separator, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: InList,
	}));

	describeConformance(Menu.SubmenuTrigger, () => ({
		refInstanceof: window.HTMLDivElement,
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
								<Menu.List>
									<Menu.FilterProvider>
										<Menu.SubmenuRoot><Part {...partProps} bind:ref /></Menu.SubmenuRoot>
									</Menu.FilterProvider>
								</Menu.List>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`,
	}));

	it('throws when Trigger is rendered without a root or handle', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Menu.Trigger)).rejects.toThrow(
				'Base UI: <Menu.Trigger> must be either used within a <Menu.Root> component or provided with a handle.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it.each([
		['Input', Menu.Input],
		['Clear', Menu.Clear],
		['Empty', Menu.Empty],
	] as const)('throws when <Menu.%s> is rendered without a filter provider', async (part, Part) => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Part as never)).rejects.toThrow(
				`Base UI: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>.`,
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
