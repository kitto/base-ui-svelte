// Ported from mui/base-ui packages/react/src/menu/link-item/MenuLinkItem.test.tsx @ v1.9.0
// PORT: react-router's MemoryRouter, Routes and Link become a `path` state, `{#if}` routes and a
// `link` snippet that does what Link's click handler does: run the element's handler, then
// prevent the default and navigate on an unmodified primary click.
import { expect, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

const RouterMenu = svelte`
	<script lang="ts">let { labels } = $props(); let path = $state('/');</script>
	{#snippet link({ children, onclick, ...props }: Record<string, any>, to: string)}
		<a
			href={to}
			{...props}
			onclick={(event: MouseEvent) => {
				onclick?.(event);
				if (
					!event.defaultPrevented &&
					event.button === 0 &&
					!(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey)
				) {
					event.preventDefault();
					path = to;
				}
			}}
		>{@render children?.()}</a>
	{/snippet}
	{#if path === '/'}<div>page one</div>{/if}
	{#if path === '/two'}<div>page two</div>{/if}
	<div data-testid="location">{path}</div>
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.LinkItem>
						{#snippet render(props)}{@render link(props, '/')}{/snippet}
						{labels[0]}
					</Menu.LinkItem>
					<Menu.LinkItem>
						{#snippet render(props)}{@render link(props, '/two')}{/snippet}
						{labels[1]}
					</Menu.LinkItem>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
`;

describe('<Menu.LinkItem />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.LinkItem, () => ({
		refInstanceof: window.HTMLAnchorElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open><Part {...partProps} bind:ref /></Menu.Root>
		`,
	}));

	describe('rendering links', () => {
		it.skipIf(isJSDOM)('react-router <Link> activates with Enter and Space', async () => {
			const { user } = await render(RouterMenu, { props: { labels: ['link 1', 'link 2'] } });

			const [link1, link2] = screen.getAllByRole('menuitem');

			const locationDisplay = screen.getByTestId('location');

			expect(screen.getByText(/page one/i)).not.toBe(null);

			expect(locationDisplay).toHaveTextContent('/');

			await act(() => {
				link2!.focus();
			});

			await waitFor(() => {
				expect(link2).toHaveFocus();
			});

			await user.keyboard('[Enter]');

			expect(locationDisplay).toHaveTextContent('/two');

			expect(screen.getByText(/page two/i)).not.toBe(null);

			await act(() => {
				link1!.focus();
			});

			await waitFor(() => {
				expect(link1).toHaveFocus();
			});

			await user.keyboard('[Enter]');

			expect(screen.getByText(/page one/i)).not.toBe(null);

			expect(locationDisplay).toHaveTextContent('/');

			await act(() => {
				link2!.focus();
			});

			await waitFor(() => {
				expect(link2).toHaveFocus();
			});

			await user.keyboard('[Space]');

			expect(locationDisplay).toHaveTextContent('/two');

			expect(screen.getByText(/page two/i)).not.toBe(null);

			await act(() => {
				link1!.focus();
			});

			await waitFor(() => {
				expect(link1).toHaveFocus();
			});

			await user.keyboard('[Space]');

			expect(screen.getByText(/page one/i)).not.toBe(null);

			expect(locationDisplay).toHaveTextContent('/');
		});

		it.skipIf(isJSDOM)(
			'does not navigate when Space is pressed during an active typeahead session',
			async () => {
				const { user } = await render(RouterMenu, { props: { labels: ['Item One', 'Item Two'] } });

				const [link1, link2] = screen.getAllByRole('menuitem');
				const locationDisplay = screen.getByTestId('location');

				await act(() => {
					link1!.focus();
				});

				await waitFor(() => {
					expect(link1).toHaveFocus();
				});

				await user.keyboard('Item T');

				await waitFor(() => {
					expect(link2).toHaveFocus();
				});

				expect(locationDisplay).toHaveTextContent('/');

				await user.keyboard('[Space]');
				expect(locationDisplay).toHaveTextContent('/');
			},
		);
	});
});
