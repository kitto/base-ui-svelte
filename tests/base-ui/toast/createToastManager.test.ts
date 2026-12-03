// Ported from mui/base-ui packages/react/src/toast/createToastManager.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toast } from '../../../src/index.js';
import { fireEvent, flushMicrotasks, screen } from '../../utils/index.js';
import { createRenderer, isJSDOM, svelte } from '../../utils/index.js';
import type { ToastObject } from '../../../src/index.js';

describe.skipIf(!isJSDOM)('createToastManager', () => {
	const { render, clock } = createRenderer();

	clock.withFakeTimers();

	describe('add', () => {
		it('adds a toast', async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				toastManager.add({
					title: 'title',
				});
			}

			const AddButton = svelte`
      	<script lang="ts">
      		let { add } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, AddButton, add } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton {add} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, AddButton, add } },
			);

			expect(screen.queryByTestId('title')).toBe(null);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			expect(screen.queryByTestId('title')).not.toBe(null);

			await clock.tick(5000);

			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('returns a toast id', async () => {
			const toastManager = Toast.createToastManager();

			const toastId = toastManager.add({
				title: 'title',
			});

			expect(toastId).toBeTypeOf('string');
		});

		it('upserts a toast when adding with an existing id', async () => {
			const toastManager = Toast.createToastManager();
			let firstToastId = '';
			let secondToastId = '';

			// PORT: the handlers assign test-scope variables, so they live in the test and reach the
			// fixture as props.
			function add() {
				firstToastId = toastManager.add({
					id: 'save',
					title: 'Saving…',
					timeout: 1000,
				});
			}

			function upsert() {
				secondToastId = toastManager.add({
					id: 'save',
					title: 'Saved',
					timeout: 1000,
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, upsert } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={upsert}>upsert</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, upsert } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {upsert} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, upsert } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));

			expect(screen.getByTestId('title')).toHaveTextContent('Saving…');
			expect(screen.queryAllByTestId('root')).toHaveLength(1);

			await clock.tick(900);

			fireEvent.click(screen.getByRole('button', { name: 'upsert' }));

			expect(firstToastId).toBe('save');
			expect(secondToastId).toBe(firstToastId);
			expect(screen.getByTestId('title')).toHaveTextContent('Saved');
			expect(screen.queryAllByTestId('root')).toHaveLength(1);

			await clock.tick(200);
			expect(screen.queryByTestId('title')).not.toBe(null);

			await clock.tick(800);
			expect(screen.queryByTestId('title')).toBe(null);
		});
	});

	describe('promise', () => {
		it('adds a toast with the loading state that is updated with the success state', async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				toastManager.promise(
					new Promise((resolve) => {
						setTimeout(() => {
							resolve('success');
						}, 1000);
					}),
					{
						loading: 'loading',
						success: 'success',
						error: 'error',
					},
				);
			}

			const AddButton = svelte`
      	<script lang="ts">
      		let { add } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, AddButton, add } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton {add} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, AddButton, add } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);
			await flushMicrotasks();

			expect(screen.queryByTestId('description')).toHaveTextContent('loading');

			await clock.tick(1000);

			expect(screen.queryByTestId('description')).toHaveTextContent('success');
		});

		it('does not inherit a loading timeout when success does not specify one', async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				toastManager.promise(
					new Promise((resolve) => {
						setTimeout(() => {
							resolve('success');
						}, 1000);
					}),
					{
						loading: {
							description: 'loading',
							timeout: 0,
						},
						success: {
							description: 'success',
						},
						error: 'error',
					},
				);
			}

			const AddButton = svelte`
      	<script lang="ts">
      		let { add } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, AddButton, add } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton {add} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, AddButton, add } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			await flushMicrotasks();

			expect(screen.queryByTestId('description')).toHaveTextContent('loading');

			await clock.tick(1000);

			expect(screen.queryByTestId('description')).toHaveTextContent('success');

			await clock.tick(5000);

			expect(screen.queryByTestId('description')).toBe(null);
		});

		it('adds a toast with the loading state that is updated with the error state', async () => {
			const toastManager = Toast.createToastManager();

			function promise() {
				toastManager
					.promise(
						new Promise((res, rej) => {
							rej(new Error('error'));
						}),
						{
							loading: 'loading',
							success: 'success',
							error: 'error',
						},
					)
					.catch(() => {
						// Swallow the error
					});
			}

			const AddButton = svelte`
      	<script lang="ts">
      		let { promise } = $props();
      	</script>
      	<button type="button" onclick={promise}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, AddButton, promise } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton {promise} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, AddButton, promise } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);
			await flushMicrotasks();

			expect(screen.getByTestId('description')).toHaveTextContent('error');
		});

		it('does not reopen a dismissed promise toast when it resolves', async () => {
			const toastManager = Toast.createToastManager();
			let resolvePromise: (value: string) => void = () => {
				throw new Error('Promise resolver should be assigned before resolving.');
			};

			function add() {
				const pendingPromise = new Promise<string>((resolve) => {
					resolvePromise = resolve;
				});

				toastManager.promise(pendingPromise, {
					loading: 'loading',
					success: 'success',
					error: 'error',
				});
			}

			const AddButton = svelte`
      	<script lang="ts">
      		let { add } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, AddButton, add } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<AddButton {add} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, AddButton, add } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));

			expect(screen.getByTestId('description')).toHaveTextContent('loading');

			fireEvent.click(screen.getByLabelText('close-press'));
			resolvePromise('success');

			await flushMicrotasks();

			expect(screen.queryByTestId('title')).toBe(null);
		});
	});

	describe('update', () => {
		it('updates a toast', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'title',
				});
			}

			function update() {
				toastManager.update(toastId, {
					title: 'updated',
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, update } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={update}>update method</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, update } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {update} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, update } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			const updateButton = screen.getByRole('button', { name: 'update method' });
			fireEvent.click(updateButton);

			expect(screen.getByTestId('title')).toHaveTextContent('updated');
		});

		it('derives the update from the current toast when given a function', async () => {
			const toastManager = Toast.createToastManager<{ count: number }>();

			let toastId: string;
			const updater = vi.fn((prevToast: ToastObject<{ count: number }>) => ({
				title: `${prevToast.title} updated`,
				data: { count: prevToast.data!.count + 1 },
			}));

			function add() {
				toastId = toastManager.add({ title: 'title', data: { count: 1 } });
			}

			function update() {
				toastManager.update(toastId, updater);
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, update } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={update}>update method</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, update } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {update} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, update } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			fireEvent.click(screen.getByRole('button', { name: 'update method' }));

			expect(updater).toHaveBeenCalledTimes(1);
			expect(updater.mock.calls[0][0].data).toEqual({ count: 1 });
			expect(screen.getByTestId('title')).toHaveTextContent('title updated');
		});

		it('resets the auto-dismiss timer when updating with the same timeout value', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'title',
					timeout: 1000,
				});
			}

			function resetTimeout() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, resetTimeout } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={resetTimeout}>reset timeout</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, resetTimeout } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {resetTimeout} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, resetTimeout } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.queryByTestId('title')).not.toBe(null);

			await clock.tick(900);
			expect(screen.queryByTestId('title')).not.toBe(null);

			fireEvent.click(screen.getByRole('button', { name: 'reset timeout' }));

			await clock.tick(200);
			expect(screen.queryByTestId('title')).not.toBe(null);

			await clock.tick(800);
			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('resets the auto-dismiss timer when updating from 0 to a timeout, then updating with the same timeout again', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'title',
					timeout: 0,
				});
			}

			function setTimeoutTo1000() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			function resetTimeoutTo1000() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, setTimeoutTo1000, resetTimeoutTo1000 } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={setTimeoutTo1000}>set timeout</button>
      	<button type="button" onclick={resetTimeoutTo1000}>reset timeout</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, setTimeoutTo1000, resetTimeoutTo1000 } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {setTimeoutTo1000} {resetTimeoutTo1000} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, setTimeoutTo1000, resetTimeoutTo1000 } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.queryByTestId('title')).not.toBe(null);

			fireEvent.click(screen.getByRole('button', { name: 'set timeout' }));

			await clock.tick(900);
			expect(screen.queryByTestId('title')).not.toBe(null);

			fireEvent.click(screen.getByRole('button', { name: 'reset timeout' }));

			await clock.tick(200);
			expect(screen.queryByTestId('title')).not.toBe(null);

			await clock.tick(800);
			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('auto-dismisses when updating timeout from 0 to a positive value', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'title',
					timeout: 0,
				});
			}

			function update() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, update } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={update}>update method</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, update } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {update} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, update } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.queryByTestId('title')).not.toBe(null);

			fireEvent.click(screen.getByRole('button', { name: 'update method' }));
			await clock.tick(1000);

			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('schedules a timer when updating a loading toast to a non-loading type', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'loading',
					type: 'loading',
				});
			}

			function update() {
				toastManager.update(toastId, {
					title: 'success',
					type: 'success',
					timeout: 1000,
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, update } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={update}>update method</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, update } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {update} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, update } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('title')).toHaveTextContent('loading');

			fireEvent.click(screen.getByRole('button', { name: 'update method' }));
			expect(screen.getByTestId('title')).toHaveTextContent('success');

			await clock.tick(1000);

			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('does not clear the auto-dismiss timer when updated twice before a re-render', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'loading',
					type: 'loading',
				});
			}

			function doubleUpdate() {
				toastManager.update(toastId, {
					type: 'success',
					timeout: 1000,
				});

				toastManager.update(toastId, {
					title: 'new',
				});
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, doubleUpdate } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={doubleUpdate}>double update</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, doubleUpdate } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {doubleUpdate} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, doubleUpdate } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			expect(screen.getByTestId('title')).toHaveTextContent('loading');

			fireEvent.click(screen.getByRole('button', { name: 'double update' }));
			expect(screen.getByTestId('title')).toHaveTextContent('new');

			await clock.tick(1000);

			expect(screen.queryByTestId('title')).toBe(null);
		});
	});

	describe('close', () => {
		it('closes a toast', async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: 'title',
				});
			}

			function close() {
				toastManager.close(toastId);
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, close } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={close}>close</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, close } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {close} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, close } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			fireEvent.click(button);

			const closeButton = screen.getByRole('button', { name: 'close' });
			fireEvent.click(closeButton);

			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('closes all toasts', async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				toastManager.add({ title: 'title' });
			}

			function close() {
				toastManager.close();
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, close } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={close}>close</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, close } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {close} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, close } },
			);

			const button = screen.getByRole('button', { name: 'add' });
			Array.from({ length: 5 }).forEach(() => {
				fireEvent.click(button);
			});

			const closeButton = screen.getByRole('button', { name: 'close' });
			fireEvent.click(closeButton);

			expect(screen.queryByTestId('title')).toBe(null);
		});

		it('does not call onClose when closing toasts that are already ending', async () => {
			const toastManager = Toast.createToastManager();
			const onCloseSpy1 = vi.fn(() => {
				toastManager.close();
			});
			const onCloseSpy2 = vi.fn();
			let toastId1: string;

			function add() {
				toastId1 = toastManager.add({
					title: 'toast 1',
					onClose: onCloseSpy1,
				});

				toastManager.add({
					title: 'toast 2',
					onClose: onCloseSpy2,
				});
			}

			function close() {
				toastManager.close(toastId1);
			}

			const Buttons = svelte`
      	<script lang="ts">
      		let { add, close } = $props();
      	</script>
      	<button type="button" onclick={add}>add</button>
      	<button type="button" onclick={close}>close</button>
      `;

			await render(
				svelte`
        	<script lang="ts"> import { List } from './test-utils/index.js'; let { toastManager, Buttons, add, close } = $props(); </script>
        	<Toast.Provider toastManager={toastManager}>
        		<Toast.Viewport>
        			<List />
        		</Toast.Viewport>
        		<Buttons {add} {close} />
        	</Toast.Provider>
        `,
				{ props: { toastManager, Buttons, add, close } },
			);

			fireEvent.click(screen.getByRole('button', { name: 'add' }));
			fireEvent.click(screen.getByRole('button', { name: 'close' }));

			expect(onCloseSpy1.mock.calls.length).toBe(1);
			expect(onCloseSpy2.mock.calls.length).toBe(1);
		});
	});
});
