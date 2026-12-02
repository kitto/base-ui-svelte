// Ported from mui/base-ui packages/react/src/toast/utils/useToastLabelPart.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import type { Component } from 'svelte';
import { Toast } from '../../../src/index.js';
import type { ToastRootToastObject } from '../../../src/index.js';
import { createRenderer, svelte } from '../../utils/index.js';
import { screen } from '../../utils/index.js';

interface LabelPartCase {
	name: string;
	Part: Component<any>;
	field: 'title' | 'description';
	attribute: string;
}

const cases: LabelPartCase[] = [
	{ name: 'Toast.Title', Part: Toast.Title, field: 'title', attribute: 'aria-labelledby' },
	{
		name: 'Toast.Description',
		Part: Toast.Description,
		field: 'description',
		attribute: 'aria-describedby',
	},
];

// PORT: Base UI renders `<Toast.Root>{node}</Toast.Root>`. Here `node` is a component that receives
// the parametrised `Part`.
const InRoot = svelte`
	<script lang="ts">
		let { toast, Node, Part } = $props();
	</script>
	<Toast.Provider>
		<Toast.Viewport>
			<Toast.Root {toast} data-testid="root">
				<Node {Part} />
			</Toast.Root>
		</Toast.Viewport>
	</Toast.Provider>
`;

describe('useToastLabelPart', () => {
	const { render } = createRenderer();

	describe.each(cases)('<$name />', ({ Part, field, attribute }) => {
		function renderInRoot(Node: Component<any>, toast: ToastRootToastObject = { id: 'test' }) {
			return render(InRoot, { props: { toast, Node, Part } });
		}

		async function addToastFromManager() {
			const { user } = await render(
				svelte`
        	<script lang="ts"> import { List, Button } from './test-utils/index.js'; </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Button />
        	</Toast.Provider>
        `,
			);

			await user.click(screen.getByRole('button', { name: 'add' }));
		}

		it('throws a descriptive error when rendered outside <Toast.Root>', async () => {
			const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

			try {
				await expect(
					render(
						svelte`
            	<script lang="ts"> let { Part } = $props(); </script>
            	<Toast.Provider>
            		<Toast.Viewport>
            			<Part />
            		</Toast.Viewport>
            	</Toast.Provider>
            `,
						{ props: { Part } },
					),
				).rejects.toThrow(
					'Base UI: ToastRootContext is missing. Toast parts must be used within <Toast.Root>.',
				);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it(`renders the toast ${field} by default`, async () => {
			await addToastFromManager();

			expect(screen.getByTestId(field)).toHaveTextContent(field);
		});

		it(`adds ${attribute} to the root element`, async () => {
			await addToastFromManager();

			expect(screen.getByTestId('root')).toHaveAttribute(attribute, screen.getByTestId(field).id);
		});

		it('does not render if it has no children', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { Toast } from '../../../src/index.js';
      		let { field } = $props();
      		const { add } = Toast.useToastManager();
      	</script>
      	<button type="button" onclick={() => add({ [field]: undefined })}>add</button>
      `;

			const { user } = await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton, field } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton {field} />
        	</Toast.Provider>
        `,
				{ props: { AddButton, field } },
			);

			await user.click(screen.getByRole('button', { name: 'add' }));

			expect(screen.getByTestId('root')).not.toHaveAttribute(attribute);
			expect(screen.queryByTestId(field)).toBe(null);
		});

		it('renders a numeric zero child', async () => {
			await renderInRoot(svelte`
      	<script lang="ts"> let { Part } = $props(); </script>
      	<Part children={0} />
      `);

			expect(screen.getByText('0')).toBeInTheDocument();
		});

		describe('prop: render', () => {
			it('renders content passed through the render prop', async () => {
				await renderInRoot(svelte`
        	<script lang="ts"> let { Part } = $props(); </script>
        	<Part>
        		{#snippet render(props)}
        			<div {...props}>render prop content</div>
        		{/snippet}
        	</Part>
        `);

				expect(screen.getByText('render prop content')).toBeInTheDocument();
			});

			it('renders content passed through a render function', async () => {
				await renderInRoot(svelte`
        	<script lang="ts"> let { Part } = $props(); </script>
        	<Part>
        		{#snippet render({ children, ...props })}
        			<div {...props}>render fn</div>
        		{/snippet}
        	</Part>
        `);

				expect(screen.getByText('render fn')).toBeInTheDocument();
			});

			it(`wires ${attribute} to a part rendered through the render prop`, async () => {
				await renderInRoot(svelte`
        	<script lang="ts"> let { Part } = $props(); </script>
        	<Part>
        		{#snippet render({ children, ...props })}
        			<div {...props}>render prop content</div>
        		{/snippet}
        	</Part>
        `);

				expect(screen.getByTestId('root')).toHaveAttribute(
					attribute,
					screen.getByText('render prop content').id,
				);
			});

			// PORT: a childless render element (`render={<div />}`) is a tag-name `render` here.
			it(`renders the toast ${field} through a childless render prop`, async () => {
				await renderInRoot(
					svelte`
          	<script lang="ts"> let { Part } = $props(); </script>
          	<Part render="div" />
          `,
					{ id: 'test', [field]: 'Toast content' },
				);

				expect(screen.getByText('Toast content')).toBeInTheDocument();
			});

			it('does not render a childless render prop when there is no content', async () => {
				await renderInRoot(svelte`
        	<script lang="ts"> let { Part } = $props(); </script>
        	<Part render="div" data-testid="part-render" />
        `);

				expect(screen.queryByTestId('part-render')).toBe(null);
				expect(screen.getByTestId('root')).not.toHaveAttribute(attribute);
			});

			it('does not render when a render function returns no element', async () => {
				await renderInRoot(svelte`
        	<script lang="ts"> let { Part } = $props(); </script>
        	<Part data-testid="part-render">
        		{#snippet render()}{/snippet}
        	</Part>
        `);

				expect(screen.getByTestId('root')).toBeInTheDocument();
				expect(screen.queryByTestId('part-render')).toBe(null);
			});
		});

		it(`clears ${attribute} from the root when the content is removed`, async () => {
			const Fixture = svelte`
      	<script lang="ts">
      		let { Part } = $props();
      		let content = $state.raw<string | null>('Toast content');
      	</script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<Toast.Root toast={{ id: 'test' }} data-testid="root">
      				<Part id="part" children={content} />
      			</Toast.Root>
      		</Toast.Viewport>
      		<button type="button" onclick={() => (content = null)}>clear</button>
      	</Toast.Provider>
      `;

			const { user } = await render(Fixture, { props: { Part } });

			const rootElement = screen.getByTestId('root');
			expect(rootElement).toHaveAttribute(attribute, 'part');

			await user.click(screen.getByRole('button', { name: 'clear' }));

			expect(screen.queryByText('Toast content')).toBe(null);
			expect(rootElement).not.toHaveAttribute(attribute);
		});

		it('does not let an older part cleanup clear a newer part', async () => {
			const Fixture = svelte`
      	<script lang="ts">
      		let { Part, parts } = $props();
      	</script>
      	<Toast.Provider>
      		<Toast.Viewport>
      			<Toast.Root toast={{ id: 'test' }} data-testid="root">
      				{#if parts !== 'new'}
      					<Part id="old-part">Old</Part>
      				{/if}
      				{#if parts !== 'old'}
      					<Part id="new-part">New</Part>
      				{/if}
      			</Toast.Root>
      		</Toast.Viewport>
      	</Toast.Provider>
      `;

			const { setProps } = await render(Fixture, { props: { Part, parts: 'old' } });

			const root = screen.getByTestId('root');
			expect(root).toHaveAttribute(attribute, 'old-part');

			await setProps({ parts: 'both' });
			expect(root).toHaveAttribute(attribute, 'new-part');

			await setProps({ parts: 'new' });
			expect(root).toHaveAttribute(attribute, 'new-part');
		});
	});
});
