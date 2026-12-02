// Ported from mui/base-ui packages/react/src/toast/useToastManager.test.tsx @ v1.9.0
import { flushSync } from 'svelte';
import { expect, vi, describe, it } from 'vitest';
import { fireEvent, flushMicrotasks, screen } from '../../utils/index.js';
import { createRenderer, isJSDOM, svelte } from '../../utils/index.js';

// PORT: React Testing Library's fireEvent.mouseEnter and mouseLeave also fire mouseover and
// mouseout, which React's onMouseEnter and onMouseLeave listen to. DOM Testing Library's do not.
function fireMouseEnter(element: Element, init?: MouseEventInit) {
	fireEvent.mouseEnter(element, init);
	fireEvent.mouseOver(element, init);
}

function fireMouseLeave(element: Element, init?: MouseEventInit) {
	fireEvent.mouseLeave(element, init);
	fireEvent.mouseOut(element, init);
}

// PORT: Base UI's `clock.tick` is synchronous, so promise callbacks run after the time moves. Ours
// is async and flushes microtasks first, so this advances the fake timers synchronously instead.
async function tick(clock: ReturnType<typeof createRenderer>['clock'], ms: number) {
	if (clock.isReal()) {
		await clock.tick(ms);
	} else {
		vi.advanceTimersByTime(ms);
		flushSync();
	}
	await flushMicrotasks();
}

describe.skipIf(!isJSDOM)('useToast', () => {
	describe('add', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		it('adds a toast to the viewport that auto-dismisses after 5s by default', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add } = useToastManager();
      	</script>
      	<button onclick={() => {
              add({
                title: 'test',
              });
            }}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { AddButton } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.queryByTestId('root')).not.toBe(null);

			await tick(clock, 5000);

			expect(screen.queryByTestId('root')).toBe(null);
		});

		it('keeps multiple providers isolated when one provider updates', async () => {
			const ProviderContents = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		let { ...props } = $props();
      		const toastManagerApi = useToastManager();
		const { add, update, toasts } = $derived(toastManagerApi);
      		const idRef: { current: string | null } = { current: null };
      	</script>
      	<Toast.Viewport>
      		{#each toasts as toast (toast.id)}
      			<Toast.Root toast={toast}>
      				<Toast.Title>
      					{toast.title}
      				</Toast.Title>
      			</Toast.Root>
      		{/each}
      	</Toast.Viewport>
      	<button onclick={() => {
                idRef.current = add({
                  title: props.title,
                });
              }}>add {props.label}</button>
      	<button onclick={() => {
                if (idRef.current) {
                  update(idRef.current, {
                    title: '' + (props.title) + ' updated',
                  });
                }
              }}>update {props.label}</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { ProviderContents } = $props(); </script>
        	<Toast.Provider>
        		<ProviderContents label="first" title="First toast" />
        	</Toast.Provider>
        	<Toast.Provider>
        		<ProviderContents label="second" title="Second toast" />
        	</Toast.Provider>
        `,
				{ props: { ProviderContents } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add first' }));
			fireEvent.click(screen.getByRole('button', { name: 'add second' }));

			expect(screen.getByText('First toast')).not.toBe(null);
			expect(screen.getByText('Second toast')).not.toBe(null);

			fireEvent.click(screen.getByRole('button', { name: 'update first' }));

			expect(screen.getByText('First toast updated')).not.toBe(null);
			expect(screen.queryByText('Second toast updated')).toBe(null);
			expect(screen.getByText('Second toast')).not.toBe(null);
		});

		it('replaces a closing toast when adding again with the same id', async () => {
			const Buttons = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const toastManagerApi = useToastManager();
		const { add, close, toasts } = $derived(toastManagerApi);
      		const toastIdRef: { current: string | null } = { current: null };
      	</script>
      	<button onclick={() => {
                toastIdRef.current = add({
                  id: 'save',
                  title: 'Saving…',
                  timeout: 0,
                });
              }}>add</button>
      	<button onclick={() => {
                if (toastIdRef.current) {
                  close(toastIdRef.current);
                }
              }}>close</button>
      	<button onclick={() => {
                toastIdRef.current = add({
                  id: 'save',
                  title: 'Saved',
                  timeout: 0,
                });
              }}>re-add</button>
      	<div data-testid="toast-count">
      		{toasts.length}
      	</div>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { Buttons } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons />
        	</Toast.Provider>
        `,
				{ props: { Buttons } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('title')).toHaveTextContent('Saving…');
			expect(screen.queryAllByTestId('root')).toHaveLength(1);

			fireEvent.click(screen.getByRole('button', { name: 'close' }));
			fireEvent.click(screen.getByRole('button', { name: 're-add' }));

			expect(screen.getByTestId('title')).toHaveTextContent('Saved');
			expect(screen.queryAllByTestId('root')).toHaveLength(1);
			expect(screen.getByTestId('toast-count')).toHaveTextContent('1');
		});

		it('does not call onRemove when replacing an ending toast', async () => {
			const onRemoveSpy = vi.fn();

			const Buttons = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		let { onRemoveSpy } = $props();
      		const toastManagerApi = useToastManager();
		const { add, close, toasts } = $derived(toastManagerApi);
      		const toastIdRef: { current: string | null } = { current: null };
      	</script>
      	<button onclick={() => {
                toastIdRef.current = add({
                  id: 'save',
                  title: 'Saving…',
                  timeout: 0,
                  onRemove: onRemoveSpy,
                });
              }}>add</button>
      	<button onclick={() => {
                if (toastIdRef.current) {
                  close(toastIdRef.current);
                }
              }}>close</button>
      	<button onclick={() => {
                toastIdRef.current = add({
                  id: 'save',
                  title: 'Saved',
                  timeout: 0,
                });
              }}>re-add</button>
      	<div data-testid="toast-count">
      		{toasts.length}
      	</div>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { Buttons, onRemoveSpy } = $props(); </script>
        	<Toast.Provider>
        		<Buttons {onRemoveSpy} />
        	</Toast.Provider>
        `,
				{ props: { Buttons, onRemoveSpy } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('toast-count')).toHaveTextContent('1');

			fireEvent.click(screen.getByRole('button', { name: 'close' }));
			fireEvent.click(screen.getByRole('button', { name: 're-add' }));

			expect(screen.getByTestId('toast-count')).toHaveTextContent('1');
			expect(onRemoveSpy).toHaveBeenCalledTimes(0);
		});

		it('calls onRemove once after replacing an ending toast and later removing the replacement', async () => {
			const onRemoveSpy = vi.fn();

			const Buttons = svelte`
      	<script lang="ts">
		import { List } from './test-utils/index.js';
      		import { useToastManager } from '../../../src/index.js';
      		let { onRemoveSpy } = $props();
      		const toastManagerApi = useToastManager();
		const { add, close, toasts } = $derived(toastManagerApi);
      		const toastIdRef: { current: string | null } = { current: null };
      		let showViewport = $state.raw(false);
      		const setShowViewport = (next: any) => { showViewport = typeof next === 'function' ? next(showViewport) : next; };
      	</script>
      	{#if showViewport}
      		<Toast.Viewport>
      			<List />
      		</Toast.Viewport>
      	{:else}
      	{/if}
      	<button onclick={() => {
                toastIdRef.current = add({
                  id: 'save',
                  title: 'Saving…',
                  timeout: 0,
                  onRemove: onRemoveSpy,
                });
              }}>add</button>
      	<button onclick={() => {
                if (toastIdRef.current) {
                  close(toastIdRef.current);
                }
              }}>close</button>
      	<button onclick={() => {
                toastIdRef.current = add({
                  id: 'save',
                  title: 'Saved',
                  timeout: 0,
                  onRemove: onRemoveSpy,
                });
              }}>re-add</button>
      	<button onclick={() => setShowViewport(true)}>show viewport</button>
      	<div data-testid="toast-count">
      		{toasts.length}
      	</div>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { Buttons, onRemoveSpy } = $props(); </script>
        	<Toast.Provider>
        		<Buttons {onRemoveSpy} />
        	</Toast.Provider>
        `,
				{ props: { Buttons, onRemoveSpy } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			fireEvent.click(screen.getByRole('button', { name: 'close' }));
			fireEvent.click(screen.getByRole('button', { name: 're-add' }));

			expect(screen.getByTestId('toast-count')).toHaveTextContent('1');
			expect(onRemoveSpy).toHaveBeenCalledTimes(0);

			fireEvent.click(screen.getByRole('button', { name: 'show viewport' }));
			fireEvent.click(screen.getByRole('button', { name: 'close' }));

			expect(onRemoveSpy).toHaveBeenCalledTimes(1);
		});

		it('ignores transitionStatus when upserting an existing toast', async () => {
			const Buttons = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const toastManagerApi = useToastManager();
		const { add, toasts } = $derived(toastManagerApi);
      	</script>
      	<button onclick={() => {
                add({
                  id: 'save',
                  title: 'Saving…',
                  timeout: 0,
                });
              }}>add</button>
      	<button onclick={() => {
                add({
                  id: 'save',
                  title: 'Saved',
                  timeout: 0,
                  transitionStatus: 'ending',
                });
              }}>upsert</button>
      	{#each toasts as toast (toast.id)}
      		<div data-testid="title-value">
      			{toast.title}
      		</div>
      		<div data-testid="transition-status">
      			{toast.transitionStatus}
      		</div>
      	{/each}
      `;

			await render(
				svelte`
        	<script lang="ts"> let { Buttons } = $props(); </script>
        	<Toast.Provider>
        		<Buttons />
        	</Toast.Provider>
        `,
				{ props: { Buttons } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('title-value')).toHaveTextContent('Saving…');
			expect(screen.getByTestId('transition-status')).toHaveTextContent('starting');

			fireEvent.click(screen.getByRole('button', { name: 'upsert' }));
			expect(screen.getByTestId('title-value')).toHaveTextContent('Saved');
			expect(screen.getByTestId('transition-status')).toHaveTextContent('starting');
		});

		it('increments updateKey when adding again with the same id', async () => {
			const Buttons = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const toastManagerApi = useToastManager();
		const { add, toasts } = $derived(toastManagerApi);
      	</script>
      	<button onclick={() => {
                add({
                  id: 'save',
                  title: 'Draft saved',
                  timeout: 0,
                });
              }}>add</button>
      	{#each toasts as toast (toast.id)}
      		<div data-testid="update-key">
      			{toast.updateKey}
      		</div>
      	{/each}
      `;

			await render(
				svelte`
        	<script lang="ts"> let { Buttons } = $props(); </script>
        	<Toast.Provider>
        		<Buttons />
        	</Toast.Provider>
        `,
				{ props: { Buttons } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('update-key')).toHaveTextContent('0');

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('update-key')).toHaveTextContent('1');
		});

		describe('option: timeout', () => {
			it('dismisses the toast after the specified timeout', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const { add } = useToastManager();
        	</script>
        	<button onclick={() => add({ title: 'test', timeout: 1000 })}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<List />
          		</Toast.Viewport>
          		<AddButton />
          	</Toast.Provider>
          `,
					{ props: { AddButton } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(screen.queryByTestId('root')).not.toBe(null);

				await tick(clock, 1000);

				expect(screen.queryByTestId('root')).toBe(null);
			});
		});

		describe('option: title', () => {
			it('renders the title', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const { add } = useToastManager();
        	</script>
        	<button onclick={() =>
                add({
                  title: 'title',
                  description: 'description',
                })}>add</button>
        `;

				const CustomList = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
        	</script>
        	{#each toasts as t (t.id)}
        		<Toast.Root toast={t} data-testid="root">
        			<Toast.Title data-testid="title">
        				{t.title}
        			</Toast.Title>
        		</Toast.Root>
        	{/each}
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(screen.queryByTestId('title')).toHaveTextContent('title');
			});
		});

		describe('option: description', () => {
			it('renders the description', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const { add } = useToastManager();
        	</script>
        	<button onclick={() =>
                add({
                  title: 'title',
                  description: 'description',
                })}>add</button>
        `;

				const CustomList = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
        	</script>
        	{#each toasts as t (t.id)}
        		<Toast.Root toast={t} data-testid="root">
        			<Toast.Description data-testid="description">
        				{t.description}
        			</Toast.Description>
        		</Toast.Root>
        	{/each}
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(screen.queryByTestId('description')).toHaveTextContent('description');
			});
		});

		describe('option: type', () => {
			it('renders the type', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const { add } = useToastManager();
        	</script>
        	<button onclick={() => add({ title: 'test', type: 'success' })}>add</button>
        `;

				const CustomList = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
        	</script>
        	{#each toasts as t (t.id)}
        		<Toast.Root toast={t} data-testid="root">
        			<Toast.Title data-testid="title">
        				{t.title}
        			</Toast.Title>
        			<span>
        				{t.type}
        			</span>
        		</Toast.Root>
        	{/each}
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(screen.queryByTestId('title')).toHaveTextContent('test');
				expect(screen.queryByText('success')).not.toBe(null);
			});
		});

		describe('option: onClose', () => {
			it('calls onClose when the toast is closed', async () => {
				const onCloseSpy = vi.fn();

				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { onCloseSpy } = $props();
        		const { add, close } = useToastManager();
        		const idRef: { current: string | null } = { current: null };
        	</script>
        	<button onclick={() => {
                  idRef.current = add({
                    title: 'test',
                    onClose: onCloseSpy,
                  });
                }}>add</button>
        	<button onclick={() => {
                  if (idRef.current) {
                    close(idRef.current);
                  }
                }}>close</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton, onCloseSpy } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<List />
          		</Toast.Viewport>
          		<AddButton {onCloseSpy} />
          	</Toast.Provider>
          `,
					{ props: { AddButton, onCloseSpy } },
				);

				const addButton = screen.getByRole('button', { name: 'add' });
				fireEvent.click(addButton);

				expect(onCloseSpy.mock.calls.length).toBe(0);

				const closeButton = screen.getByRole('button', { name: 'close' });
				fireEvent.click(closeButton);

				expect(onCloseSpy.mock.calls.length).toBe(1);
			});

			it('calls onClose when the toast auto-dismisses', async () => {
				const onCloseSpy = vi.fn();

				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { onCloseSpy } = $props();
        		const { add } = useToastManager();
        	</script>
        	<button onclick={() => {
                add({
                  title: 'test',
                  timeout: 1000,
                  onClose: onCloseSpy,
                });
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton, onCloseSpy } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<List />
          		</Toast.Viewport>
          		<AddButton {onCloseSpy} />
          	</Toast.Provider>
          `,
					{ props: { AddButton, onCloseSpy } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(onCloseSpy.mock.calls.length).toBe(0);

				await tick(clock, 1000);

				expect(onCloseSpy.mock.calls.length).toBe(1);
			});
		});

		describe('option: onRemove', () => {
			it('calls onRemove when the toast is removed', async () => {
				const onRemoveSpy = vi.fn();

				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { onRemoveSpy } = $props();
        		const { add, close } = useToastManager();
        		const idRef: { current: string | null } = { current: null };
        	</script>
        	<button onclick={() => {
                  idRef.current = add({
                    title: 'test',
                    onRemove: onRemoveSpy,
                  });
                }}>add</button>
        	<button onclick={() => {
                  if (idRef.current) {
                    close(idRef.current);
                  }
                }}>close</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton, onRemoveSpy } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<List />
          		</Toast.Viewport>
          		<AddButton {onRemoveSpy} />
          	</Toast.Provider>
          `,
					{ props: { AddButton, onRemoveSpy } },
				);

				const addButton = screen.getByRole('button', { name: 'add' });
				fireEvent.click(addButton);

				expect(onRemoveSpy.mock.calls.length).toBe(0);

				const closeButton = screen.getByRole('button', { name: 'close' });
				fireEvent.click(closeButton);

				expect(onRemoveSpy.mock.calls.length).toBe(1);
			});
		});

		describe('option: priority', () => {
			it('applies correct ARIA attributes for high priority toasts', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		const { add } = useToastManager();
        	</script>
        	<button onclick={() => add({ title: 'high priority', priority: 'high' })}>add high</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> import { List } from './test-utils/index.js'; let { AddButton } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<List />
          		</Toast.Viewport>
          		<AddButton />
          	</Toast.Provider>
          `,
					{ props: { AddButton } },
				);

				const highPriorityButton = screen.getByRole('button', { name: 'add high' });
				fireEvent.click(highPriorityButton);

				const highRoot = screen.getByTestId('root');

				expect(highRoot.getAttribute('role')).toBe('alertdialog');
				expect(highRoot.getAttribute('aria-modal')).toBe('false');
				expect(screen.getByRole('alert')).not.toBe(null);
				expect(screen.getByRole('alert').getAttribute('aria-atomic')).toBe('true');

				const closeHighButton = screen.getByLabelText('close-press');
				fireEvent.click(closeHighButton);

				expect(screen.queryByRole('alert')).toBe(null);
			});
		});
	});

	describe('promise', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		const CustomList = svelte`
    	<script lang="ts">
    		import { useToastManager } from '../../../src/index.js';
    		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
    	</script>
    	{#each toasts as t (t.id)}
    		<Toast.Root toast={t} data-testid="root">
    			<Toast.Title data-testid="title">
    				{t.title}
    			</Toast.Title>
    			<Toast.Description data-testid="description">
    				{t.description}
    			</Toast.Description>
    			<Toast.Close aria-label="close-press" />
    			<span>
    				{t.type}
    			</span>
    		</Toast.Root>
    	{/each}
    `;

		it('displays success state as description after promise resolves', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		let { setTimeout } = $props();
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() => {
              promise(
                new Promise((res) => {
                  setTimeout(() => {
                    res('success');
                  }, 1000);
                }),
                {
                  loading: 'loading',
                  success: 'success',
                  error: 'error',
                },
              );
            }}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton {setTimeout} />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton, setTimeout } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.getByTestId('description')).toHaveTextContent('loading');

			await tick(clock, 1000);

			expect(screen.getByTestId('description')).toHaveTextContent('success');
		});

		it('displays error state as description after promise rejects', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		let { setTimeout } = $props();
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() => {
              promise(
                new Promise((res, rej) => {
                  setTimeout(() => {
                    rej(new Error('error'));
                  }, 1000);
                }),
                {
                  loading: 'loading',
                  success: 'success',
                  error: 'error',
                },
              ).catch(() => {
                // Explicitly catch rejection to prevent test failure
              });
            }}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton {setTimeout} />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton, setTimeout } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.getByTestId('description')).toHaveTextContent('loading');

			await tick(clock, 1000);

			expect(screen.getByTestId('description')).toHaveTextContent('error');
		});

		it('passes data when success is a function', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() =>
              promise(
                new Promise((res) => {
                  res('test success');
                }),
                {
                  loading: 'loading',
                  success: (data) => '' + (data),
                  error: 'error',
                },
              )}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.getByTestId('description')).toHaveTextContent('loading');

			await tick(clock, 1000);

			expect(screen.getByTestId('description')).toHaveTextContent('test success');
		});

		it('accepts a function that returns full options for the success state', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() =>
              promise(
                new Promise<string>((res) => {
                  res('everything');
                }),
                {
                  loading: 'loading',
                  success: (data) => ({
                    title: 'saved ' + (data),
                    description: 'done',
                    timeout: 2000,
                  }),
                  error: 'error',
                },
              )}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));

			await tick(clock, 1000);

			expect(screen.getByTestId('title')).toHaveTextContent('saved everything');
			expect(screen.getByTestId('description')).toHaveTextContent('done');

			// The `timeout` from the resolved options object is honored too.
			await tick(clock, 1999);
			expect(screen.queryByTestId('root')).not.toBe(null);

			await tick(clock, 2);
			expect(screen.queryByTestId('root')).toBe(null);
		});

		it('passes data when error is a function', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() =>
              promise(
                new Promise((res, rej) => {
                  rej(new Error('test error'));
                }),
                {
                  loading: 'loading',
                  success: 'success',
                  error: (error: Error) => '' + (error.message),
                },
              ).catch(() => {
                // Explicitly catch rejection to prevent test failure
              })}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.getByTestId('description')).toHaveTextContent('loading');

			await tick(clock, 1000);

			expect(screen.getByTestId('description')).toHaveTextContent('test error');
		});

		it('supports custom options', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() =>
              promise(
                new Promise((res) => {
                  res('success');
                }),
                {
                  loading: {
                    title: 'loading title',
                    description: 'loading description',
                  },
                  success: 'success',
                  error: 'error',
                },
              )}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.getByTestId('title')).toHaveTextContent('loading title');
			expect(screen.getByTestId('description')).toHaveTextContent('loading description');

			await flushMicrotasks();
		});

		it('does not reopen a dismissed promise toast when it resolves', async () => {
			let resolvePromise: (value: string) => void = () => {
				throw new Error('Promise resolver should be assigned before resolving.');
			};

			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		let { setResolvePromise } = $props();
      		const { promise } = useToastManager();
      	</script>
      	<button onclick={() => {
              const pendingPromise = new Promise<string>((resolve) => {
                setResolvePromise(resolve);
              });

              promise(pendingPromise, {
                loading: 'loading',
                success: 'success',
                error: 'error',
              });
            }}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton, setResolvePromise } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton {setResolvePromise} />
        	</Toast.Provider>
        `,
				// PORT: the fixture hands the resolver back through a setter, since it cannot assign a
				// test-scope variable.
				{
					props: {
						CustomList,
						AddButton,
						setResolvePromise: (resolve: (value: string) => void) => {
							resolvePromise = resolve;
						},
					},
				},
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));

			expect(screen.getByTestId('description')).toHaveTextContent('loading');

			fireEvent.click(screen.getByLabelText('close-press'));
			resolvePromise('success');

			await flushMicrotasks();

			expect(screen.queryByTestId('root')).toBe(null);
		});

		describe('timeout handling', () => {
			it('auto-dismisses success toast after default timeout when promise resolves', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res) => {
                    setTimeout(() => {
                      res('success');
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: 'success',
                    error: 'error',
                  },
                );
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(screen.getByTestId('description')).toHaveTextContent('loading');

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('success');

				await tick(clock, 5000);

				expect(screen.queryByTestId('root')).toBe(null);
			});

			it('auto-dismisses error toast after default timeout when promise rejects', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res, rej) => {
                    setTimeout(() => {
                      rej(new Error('error'));
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: 'success',
                    error: 'error',
                  },
                ).catch(() => {
                  // Explicitly catch rejection to prevent test failure
                });
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				expect(screen.getByTestId('description')).toHaveTextContent('loading');

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('error');

				await tick(clock, 5000);
				expect(screen.queryByTestId('root')).toBe(null);
			});

			it('uses custom timeout from success options when promise resolves', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res) => {
                    setTimeout(() => {
                      res('success');
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: {
                      description: 'success',
                      timeout: 2000,
                    },
                    error: 'error',
                  },
                );
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('success');

				await tick(clock, 1000);
				expect(screen.getByTestId('root')).not.toBe(null);

				await tick(clock, 1000);
				expect(screen.queryByTestId('root')).toBe(null);
			});

			it('uses custom timeout from error options when promise rejects', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res, rej) => {
                    setTimeout(() => {
                      rej(new Error('error'));
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: 'success',
                    error: {
                      description: 'error',
                      timeout: 3000,
                    },
                  },
                ).catch(() => {
                  // Explicitly catch rejection to prevent test failure
                });
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('error');

				await tick(clock, 2000);
				expect(screen.getByTestId('root')).not.toBe(null);

				await tick(clock, 1000);
				expect(screen.queryByTestId('root')).toBe(null);
			});

			it('uses provider timeout when no custom timeout is specified', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res) => {
                    setTimeout(() => {
                      res('success');
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: 'success',
                    error: 'error',
                  },
                );
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider timeout={1000}>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('success');

				await tick(clock, 1000);
				expect(screen.queryByTestId('root')).toBe(null);
			});

			it('does not inherit a loading timeout when success does not specify one', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res) => {
                    setTimeout(() => {
                      res('success');
                    }, 1000);
                  }),
                  {
                    loading: {
                      description: 'loading',
                      timeout: 0,
                    },
                    success: 'success',
                    error: 'error',
                  },
                );
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				fireEvent.click(screen.getByRole('button', { name: 'add' }));
				expect(screen.getByTestId('description')).toHaveTextContent('loading');

				await tick(clock, 1000);
				expect(screen.getByTestId('description')).toHaveTextContent('success');

				await tick(clock, 5000);
				expect(screen.queryByTestId('root')).toBe(null);
			});

			it('does not auto-dismiss when timeout is set to 0', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res) => {
                    setTimeout(() => {
                      res('success');
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: {
                      description: 'success',
                      timeout: 0,
                    },
                    error: 'error',
                  },
                );
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('success');

				await tick(clock, 10000);
				expect(screen.getByTestId('root')).not.toBe(null);
			});

			it('pauses timers when hovering over toast', async () => {
				const AddButton = svelte`
        	<script lang="ts">
        		import { useToastManager } from '../../../src/index.js';
        		let { setTimeout } = $props();
        		const { promise } = useToastManager();
        	</script>
        	<button onclick={() => {
                promise(
                  new Promise((res) => {
                    setTimeout(() => {
                      res('success');
                    }, 1000);
                  }),
                  {
                    loading: 'loading',
                    success: {
                      description: 'success',
                      timeout: 3000,
                    },
                    error: 'error',
                  },
                );
              }}>add</button>
        `;

				await render(
					svelte`
          	<script lang="ts"> let { CustomList, AddButton, setTimeout } = $props(); </script>
          	<Toast.Provider>
          		<Toast.Viewport>
          			<CustomList />
          		</Toast.Viewport>
          		<AddButton {setTimeout} />
          	</Toast.Provider>
          `,
					{ props: { CustomList, AddButton, setTimeout } },
				);

				const button = screen.getByRole('button', { name: 'add' });
				fireEvent.click(button);

				await tick(clock, 1000);

				expect(screen.getByTestId('description')).toHaveTextContent('success');

				await tick(clock, 1000);

				const toast = screen.getByTestId('root');
				fireMouseEnter(toast);

				await tick(clock, 5000);
				expect(screen.getByTestId('root')).not.toBe(null);

				fireMouseLeave(toast);
				await tick(clock, 2000);
				expect(screen.queryByTestId('root')).toBe(null);
			});
		});
	});

	describe('update', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		const CustomList = svelte`
    	<script lang="ts">
    		import { useToastManager } from '../../../src/index.js';
    		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
    	</script>
    	{#each toasts as t (t.id)}
    		<Toast.Root toast={t} data-testid="root">
    			<Toast.Title data-testid="title">
    				{t.title}
    			</Toast.Title>
    		</Toast.Root>
    	{/each}
    `;

		it('updates the toast', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add, update } = useToastManager();
      		const idRef: { current: string | null } = { current: null };
      	</script>
      	<button type="button" onclick={() => {
                idRef.current = add({ title: 'test' });
              }}>add</button>
      	<button type="button" onclick={() => {
                if (idRef.current) {
                  update(idRef.current, { title: 'updated' });
                }
              }}>update</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.getByTestId('title')).toHaveTextContent('test');

			const updateButton = screen.getByRole('button', { name: 'update' });
			fireEvent.click(updateButton);

			expect(screen.getByTestId('title')).toHaveTextContent('updated');
		});

		it('increments updateKey when updating a toast', async () => {
			const Buttons = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const toastManagerApi = useToastManager();
		const { add, update, toasts } = $derived(toastManagerApi);
      		const idRef: { current: string | null } = { current: null };
      	</script>
      	<button type="button" onclick={() => {
                idRef.current = add({
                  id: 'save',
                  title: 'Draft saved',
                  timeout: 0,
                });
              }}>add</button>
      	<button type="button" onclick={() => {
                if (idRef.current) {
                  update(idRef.current, { title: 'Draft synced' });
                }
              }}>update</button>
      	{#each toasts as toast (toast.id)}
      		<div data-testid="update-key">
      			{toast.updateKey}
      		</div>
      	{/each}
      `;

			await render(
				svelte`
        	<script lang="ts"> let { Buttons } = $props(); </script>
        	<Toast.Provider>
        		<Buttons />
        	</Toast.Provider>
        `,
				{ props: { Buttons } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('update-key')).toHaveTextContent('0');

			fireEvent.click(screen.getByRole('button', { name: 'update' }));
			expect(screen.getByTestId('update-key')).toHaveTextContent('1');
		});

		it('auto-dismisses when timeout changes from 0 to a positive value', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add, update } = useToastManager();
      		const idRef: { current: string | null } = { current: null };
      	</script>
      	<button type="button" onclick={() => {
                idRef.current = add({ title: 'test', timeout: 0 });
              }}>add</button>
      	<button type="button" onclick={() => {
                if (idRef.current) {
                  update(idRef.current, { timeout: 1000 });
                }
              }}>update</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.queryByTestId('root')).not.toBe(null);

			fireEvent.click(screen.getByRole('button', { name: 'update' }));
			await tick(clock, 1000);

			expect(screen.queryByTestId('root')).toBe(null);
		});

		it('schedules a timer when updating a loading toast to a non-loading type', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add, update } = useToastManager();
      		const idRef: { current: string | null } = { current: null };
      	</script>
      	<button type="button" onclick={() => {
                idRef.current = add({ title: 'loading', type: 'loading' });
              }}>add</button>
      	<button type="button" onclick={() => {
                if (idRef.current) {
                  update(idRef.current, { title: 'success', type: 'success', timeout: 1000 });
                }
              }}>update</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('title')).toHaveTextContent('loading');

			fireEvent.click(screen.getByRole('button', { name: 'update' }));
			expect(screen.getByTestId('title')).toHaveTextContent('success');

			await tick(clock, 1000);
			expect(screen.queryByTestId('root')).toBe(null);
		});
	});

	describe('close', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		const CustomList = svelte`
    	<script lang="ts">
    		import { useToastManager } from '../../../src/index.js';
    		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
    	</script>
    	{#each toasts as t (t.id)}
    		<Toast.Root toast={t} data-testid="root">
    			<Toast.Title data-testid="title">
    				{t.title}
    			</Toast.Title>
    		</Toast.Root>
    	{/each}
    `;

		it('closes a toast', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add, close } = useToastManager();
      		const idRef: { current: string | null } = { current: null };
      	</script>
      	<button onclick={() => {
                idRef.current = add({ title: 'test' });
              }}>add</button>
      	<button onclick={() => {
                if (idRef.current) {
                  close(idRef.current);
                }
              }}>close</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			const addButton = screen.getByRole('button', { name: 'add' });
			fireEvent.click(addButton);

			expect(screen.getByTestId('root')).not.toBe(null);

			const closeButton = screen.getByRole('button', { name: 'close' });
			fireEvent.click(closeButton);

			expect(screen.queryByTestId('root')).toBe(null);
		});

		it('closes all toasts', async () => {
			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add, close } = useToastManager();
      	</script>
      	<button onclick={() => {
                add({ title: 'test' });
              }}>add</button>
      	<button onclick={() => {
                close();
              }}>close</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { CustomList, AddButton } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<CustomList />
        		</Toast.Viewport>
        		<AddButton />
        	</Toast.Provider>
        `,
				{ props: { CustomList, AddButton } },
			);

			const addButton = screen.getByRole('button', { name: 'add' });
			Array.from({ length: 5 }).forEach(() => {
				fireEvent.click(addButton);
			});

			expect(screen.getAllByTestId('root')).toHaveLength(5);

			const closeButton = screen.getByRole('button', { name: 'close' });
			fireEvent.click(closeButton);

			expect(screen.queryByTestId('root')).toBe(null);
		});
	});

	describe('prop: timeout', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		it('applies a changed timeout to toasts added afterwards', async () => {
			const App = svelte`
      	<script lang="ts">
		import { List } from './test-utils/index.js';
      		let { AddButton, ...props } = $props();
      	</script>
      	<Toast.Provider timeout={props.timeout}>
      		<Toast.Viewport>
      			<List />
      		</Toast.Viewport>
      		<AddButton />
      	</Toast.Provider>
      `;

			const AddButton = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add } = useToastManager();
      	</script>
      	<button onclick={() => add({ title: 'test' })}>add</button>
      `;

			const { setProps } = await render(App, { props: { timeout: 5000, AddButton } });

			await setProps({ timeout: 1000 });

			fireEvent.click(screen.getByRole('button', { name: 'add' }));

			await tick(clock, 999);
			expect(screen.queryByTestId('root')).not.toBe(null);

			await tick(clock, 2);
			expect(screen.queryByTestId('root')).toBe(null);
		});
	});

	describe('prop: limit', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		const TestList = svelte`
    	<script lang="ts">
    		import { useToastManager } from '../../../src/index.js';
    		let count = $state.raw(0);
    		const setCount = (next: any) => { count = typeof next === 'function' ? next(count) : next; };
    		const toastManagerApi = useToastManager();
		const { toasts, add } = $derived(toastManagerApi);
    	</script>
    	{#each toasts as t (t.id)}
    		<Toast.Root toast={t} data-testid={t.title}>
    			<Toast.Close data-testid="close-{t.title}" />
    		</Toast.Root>
    	{/each}
    	<button onclick={() => {
              const nextCount = count + 1;
              setCount(nextCount);
              add({ title: 'toast-' + (nextCount) });
            }}>add</button>
    `;

		it('marks toasts as limited when the limit is exceeded', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { TestList } = $props(); </script>
        	<Toast.Provider limit={2}>
        		<Toast.Viewport>
        			<TestList />
        		</Toast.Viewport>
        	</Toast.Provider>
        `,
				{ props: { TestList } },
			);

			const addButton = screen.getByRole('button', { name: 'add' });

			fireEvent.click(addButton);
			const toast1 = screen.getByTestId('toast-1');
			expect(toast1).not.toHaveAttribute('data-limited');

			fireEvent.click(addButton);
			const toast2 = screen.getByTestId('toast-2');
			expect(toast2).not.toHaveAttribute('data-limited');

			fireEvent.click(addButton);
			const toast3 = screen.getByTestId('toast-3');
			expect(toast3).not.toHaveAttribute('data-limited');
			expect(toast1).toHaveAttribute('data-limited');
		});

		it('unmarks toasts as limited when the limit is not exceeded', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { TestList } = $props(); </script>
        	<Toast.Provider limit={2}>
        		<Toast.Viewport>
        			<TestList />
        		</Toast.Viewport>
        	</Toast.Provider>
        `,
				{ props: { TestList } },
			);

			const addButton = screen.getByRole('button', { name: 'add' });

			fireEvent.click(addButton);
			const toast1 = screen.getByTestId('toast-1');
			expect(toast1).not.toHaveAttribute('data-limited');

			fireEvent.click(addButton);
			const toast2 = screen.getByTestId('toast-2');
			expect(toast2).not.toHaveAttribute('data-limited');

			fireEvent.click(addButton);
			const toast3 = screen.getByTestId('toast-3');
			expect(toast3).not.toHaveAttribute('data-limited');

			const closeToast3 = screen.getByTestId('close-toast-3');
			fireEvent.click(closeToast3);

			expect(toast1).not.toHaveAttribute('data-limited');
		});

		it('preserves limited state when upserting a limited toast', async () => {
			const LimitedToastExample = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const toastManagerApi = useToastManager();
		const { add, toasts } = $derived(toastManagerApi);
      	</script>
      	{#each toasts as toast (toast.id)}
      		<Toast.Root toast={toast} data-testid={String(toast.title)}>
      			<Toast.Title />
      		</Toast.Root>
      	{/each}
      	<button onclick={() => {
                add({ id: 'save', title: 'Saving…', timeout: 0 });
              }}>add save</button>
      	<button onclick={() => {
                add({ id: 'other', title: 'Other toast', timeout: 0 });
              }}>add other</button>
      	<button onclick={() => {
                add({ id: 'save', title: 'Saved', timeout: 0 });
              }}>upsert save</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { LimitedToastExample } = $props(); </script>
        	<Toast.Provider limit={1}>
        		<Toast.Viewport>
        			<LimitedToastExample />
        		</Toast.Viewport>
        	</Toast.Provider>
        `,
				{ props: { LimitedToastExample } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add save' }));
			const savingToast = screen.getByTestId('Saving…');
			expect(savingToast).not.toHaveAttribute('data-limited');

			fireEvent.click(screen.getByRole('button', { name: 'add other' }));
			expect(savingToast).toHaveAttribute('data-limited');
			expect(screen.getByTestId('Other toast')).not.toHaveAttribute('data-limited');

			fireEvent.click(screen.getByRole('button', { name: 'upsert save' }));
			const savedToast = screen.getByTestId('Saved');
			expect(savedToast).toHaveAttribute('data-limited');
			expect(screen.getByTestId('Other toast')).not.toHaveAttribute('data-limited');
		});

		it('recomputes limited toasts when the limit prop changes', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { TestList, ...props } = $props();
      	</script>
      	<Toast.Provider limit={props.limit}>
      		<Toast.Viewport>
      			<TestList />
      		</Toast.Viewport>
      	</Toast.Provider>
      `;

			const { setProps } = await render(App, { props: { limit: 1, TestList } });

			const addButton = screen.getByRole('button', { name: 'add' });
			fireEvent.click(addButton);
			fireEvent.click(addButton);

			const toast1 = screen.getByTestId('toast-1');
			const toast2 = screen.getByTestId('toast-2');

			expect(toast2).not.toHaveAttribute('data-limited');
			expect(toast1).toHaveAttribute('data-limited');

			// Raising the limit un-limits the older toast.
			await setProps({ limit: 2 });
			expect(toast1).not.toHaveAttribute('data-limited');

			// Lowering it again re-limits it.
			await setProps({ limit: 1 });
			expect(toast1).toHaveAttribute('data-limited');
		});
	});

	describe('in dialog', () => {
		const { clock, render } = createRenderer();

		clock.withFakeTimers();

		const DialogToastExample = svelte`
    	<script lang="ts">
    		import { useToastManager } from '../../../src/index.js';
    		const { add } = useToastManager();
    		let isOpen = $state.raw(false);
    		const setIsOpen = (next: any) => { isOpen = typeof next === 'function' ? next(isOpen) : next; };
    	</script>
    	<button onclick={() => setIsOpen(true)}>open dialog</button>
    	<Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
    		<Dialog.Portal>
    			<Dialog.Backdrop />
    			<Dialog.Popup>
    				<button onclick={() =>
                    add({
                      title: 'Toast in dialog',
                      description: 'This toast is in a dialog',
                    })}>add</button>
    				<Dialog.Close />
    			</Dialog.Popup>
    		</Dialog.Portal>
    	</Dialog.Root>
    `;

		const ToastInDialogList = svelte`
    	<script lang="ts">
    		import { useToastManager } from '../../../src/index.js';
    		const toastManagerApi = useToastManager();
		const { toasts } = $derived(toastManagerApi);
    	</script>
    	{#each toasts as toast (toast.id)}
    		<Toast.Root toast={toast} data-testid="toast-root">
    			<Toast.Title data-testid="toast-title">
    				{toast.title}
    			</Toast.Title>
    			<Toast.Description data-testid="toast-description">
    				{toast.description}
    			</Toast.Description>
    			<Toast.Close data-testid="toast-close" aria-label="close" />
    		</Toast.Root>
    	{/each}
    `;

		it('toasts in dialogs are accessible and not aria-hidden', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { ToastInDialogList, DialogToastExample } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<ToastInDialogList />
        		</Toast.Viewport>
        		<DialogToastExample />
        	</Toast.Provider>
        `,
				{ props: { ToastInDialogList, DialogToastExample } },
			);

			const openDialogButton = screen.getByRole('button', { name: 'open dialog' });
			fireEvent.click(openDialogButton);

			expect(screen.getByRole('dialog')).not.toBe(null);

			const addToastButton = screen.getByRole('button', { name: 'add' });
			fireEvent.click(addToastButton);

			const toastRoot = screen.getByTestId('toast-root');
			expect(toastRoot).not.toBe(null);
			expect(screen.getByTestId('toast-title')).toHaveTextContent('Toast in dialog');
			expect(screen.getByTestId('toast-description')).toHaveTextContent(
				'This toast is in a dialog',
			);
		});

		it('high priority toasts in dialogs have correct accessibility structure', async () => {
			const HighPriorityToastInDialog = svelte`
      	<script lang="ts">
      		import { useToastManager } from '../../../src/index.js';
      		const { add } = useToastManager();
      	</script>
      	<Dialog.Root open>
      		<Dialog.Portal>
      			<Dialog.Backdrop />
      			<Dialog.Popup>
      				<button onclick={() => {
                    add({
                      title: 'High priority toast',
                      description: 'This is urgent',
                      priority: 'high',
                    });
                  }}>add</button>
      			</Dialog.Popup>
      		</Dialog.Portal>
      	</Dialog.Root>
      `;

			await render(
				svelte`
        	<script lang="ts"> let { ToastInDialogList, HighPriorityToastInDialog } = $props(); </script>
        	<Toast.Provider>
        		<Toast.Viewport>
        			<ToastInDialogList />
        		</Toast.Viewport>
        		<HighPriorityToastInDialog />
        	</Toast.Provider>
        `,
				{ props: { ToastInDialogList, HighPriorityToastInDialog } },
			);

			const addToastButton = screen.getByRole('button', { name: 'add' });
			fireEvent.click(addToastButton);

			const toastRoot = screen.getByTestId('toast-root');
			expect(toastRoot).toHaveAttribute('aria-hidden', 'true');
			expect(screen.queryByRole('alert')).not.toBe(null);
		});
	});
});
