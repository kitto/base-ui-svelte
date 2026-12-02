// Ported from mui/base-ui packages/react/src/use-render/useRender.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../utils/index.js';

describe('useRender', () => {
	const { render } = createRenderer();

	it('render props does not overwrite className in a render function when unspecified', async () => {
		const { container } = await render(
			svelte`
				<script lang="ts">
					let { class: className = undefined } = $props();
				</script>
				<RenderElement props={{ class: className }}>
					{#snippet render(props, state)}
						<span {...props} class={'my-span ' + (props.class ?? '')} {...state}></span>
					{/snippet}
				</RenderElement>
			`,
		);

		const element = container.firstElementChild;

		expect(element).toHaveAttribute('class', 'my-span ');
	});

	it('refs are handled as expected', async () => {
		const refs: Array<{ current: HTMLElement | null }> = [];

		const { container } = await render(
			svelte`
				<script lang="ts">
					let { onRefs } = $props();
					const ref1 = { current: null };
					const ref2 = { current: null };
					$effect(() => {
						onRefs([ref1, ref2]);
					});
				</script>
				<RenderElement refs={[ref1, ref2]}>
					{#snippet render(props, state)}
						<span {...props} {...state}></span>
					{/snippet}
				</RenderElement>
			`,
			{
				props: {
					onRefs: (next: Array<{ current: HTMLElement | null }>) => {
						refs[0] = next[0];
						refs[1] = next[1];
					},
				},
			},
		);
		expect(refs.length).toBe(2);

		refs.forEach((ref) => {
			expect(ref).toEqual({ current: container.firstElementChild });
		});
	});

	describe('param: defaultTagName', () => {
		it('renders div by default if no defaultTagName and no render params are provided', async () => {
			const { container } = await render(svelte`<RenderElement />`);
			expect(container.firstElementChild).toHaveProperty('tagName', 'DIV');
		});

		it('renders the element with the default tag with no render prop', async () => {
			const { container, setProps } = await render(
				svelte`
					<script lang="ts">
						let { defaultTagName } = $props();
					</script>
					<RenderElement {defaultTagName} />
				`,
				{ props: { defaultTagName: 'div' } },
			);
			expect(container.firstElementChild).toHaveProperty('tagName', 'DIV');

			await setProps({ defaultTagName: 'span' });
			expect(container.firstElementChild).toHaveProperty('tagName', 'SPAN');
		});

		it('is overwritten by the render prop', async () => {
			const { container, setProps } = await render(
				svelte`
					<script lang="ts">
						let { defaultTagName, render } = $props();
					</script>
					<RenderElement {defaultTagName} {render} />
				`,
				{ props: { defaultTagName: 'div', render: 'span' } },
			);
			expect(container.firstElementChild).toHaveProperty('tagName', 'SPAN');

			await setProps({ defaultTagName: 'a' });
			expect(container.firstElementChild).toHaveProperty('tagName', 'SPAN');
		});
	});

	describe('state to data attributes', () => {
		it('converts state to data attributes automatically', async () => {
			const { container } = await render(
				svelte`<RenderElement render="button" state={{ active: true, index: 42 }} />`,
			);
			const button = container.firstElementChild;

			expect(button).toHaveAttribute('data-active', '');
			expect(button).toHaveAttribute('data-index', '42');
		});

		it('handles undefined values in state', async () => {
			const { container } = await render(
				svelte`<RenderElement render="div" state={{ defined: 'value', notDefined: undefined }} />`,
			);
			const div = container.firstElementChild;

			expect(div).toHaveAttribute('data-defined', 'value');
			expect(div).not.toHaveAttribute('data-notdefined');
		});

		it('merges state-based data attributes with existing props', async () => {
			const { container } = await render(
				svelte`
					<RenderElement
						render="button"
						state={{ form: 'login' }}
						props={{ class: 'btn-primary', id: 'submit-btn', 'data-existing': 'prop' }}
					/>
				`,
			);
			const button = container.firstElementChild;

			expect(button).toHaveAttribute('data-form', 'login');

			expect(button).toHaveAttribute('class', 'btn-primary');
			expect(button).toHaveAttribute('id', 'submit-btn');

			expect(button).toHaveAttribute('data-existing', 'prop');
		});

		it('props override state-based data attributes', async () => {
			const { container } = await render(
				svelte`
					<RenderElement render="button" state={{ active: true }} props={{ 'data-active': 'false' }} />
				`,
			);
			const button = container.firstElementChild;

			expect(button).toHaveAttribute('data-active', 'false');
		});

		it('handles empty state', async () => {
			const { container } = await render(
				svelte`<RenderElement render="span" state={{}} props={{ class: 'test-class' }} />`,
			);
			const span = container.firstElementChild;

			expect(span).toHaveAttribute('class', 'test-class');

			const attributeNames = Array.from(span?.attributes ?? [], (attr) => attr.name);
			expect(attributeNames.filter((name) => name.startsWith('data-'))).toEqual([]);
		});

		it('handles undefined state', async () => {
			const { container } = await render(
				svelte`
					<RenderElement
						render="div"
						state={undefined}
						props={{ class: 'test-class', 'data-from-props': 'value' }}
					/>
				`,
			);
			const div = container.firstElementChild;

			expect(div).toHaveAttribute('class', 'test-class');
			expect(div).toHaveAttribute('data-from-props', 'value');
		});

		it('converts boolean values in state to data attributes', async () => {
			const { container } = await render(
				svelte`<RenderElement render="button" state={{ active: true, disabled: false }} />`,
			);
			const button = container.firstElementChild;

			expect(button).toHaveAttribute('data-active', '');
			expect(button).not.toHaveAttribute('data-disabled');
		});

		it('converts number values in state to data attributes', async () => {
			const { container } = await render(
				svelte`<RenderElement render="div" state={{ count: 0, index: 42, percentage: 99.9 }} />`,
			);
			const div = container.firstElementChild;

			expect(div).not.toHaveAttribute('data-count');
			expect(div).toHaveAttribute('data-index', '42');
			expect(div).toHaveAttribute('data-percentage', '99.9');
		});

		it('supports custom stateAttributesMapping for kebab-case conversion', async () => {
			const { container } = await render(
				svelte`
					<RenderElement
						render="button"
						state={{ isActive: true, itemCount: 5, userName: 'John' }}
						stateAttributesMapping={{
							isActive: (value) => (value ? { 'data-is-active': '' } : null),
							itemCount: (value) => ({ 'data-item-count': value.toString() }),
							userName: (value) => ({ 'data-user-name': value }),
						}}
					/>
				`,
			);
			const button = container.firstElementChild;

			expect(button).toHaveAttribute('data-is-active', '');
			expect(button).toHaveAttribute('data-item-count', '5');
			expect(button).toHaveAttribute('data-user-name', 'John');
		});
	});
});
