// Ported from mui/base-ui packages/react/src/combobox/items/createItems.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, svelte, expectEmptyDOMElement } from '../../utils/index.js';
import { act, fireEvent, flushMicrotasks, screen, waitFor } from '../../utils/index.js';

interface User {
	id: number;
	name: string;
}

const users: User[] = [
	{ id: 1, name: 'Alice' },
	{ id: 2, name: 'Bob' },
	{ id: 3, name: 'Carol' },
];

interface ApiUser {
	id: string;
	name: string;
	role: string;
	email: string;
}

interface AssignmentResponse {
	users: ApiUser[];
	assigneeId: string | null;
}

const apiUsers: ApiUser[] = [
	{
		id: 'user-1',
		name: 'Alice',
		role: 'Engineer',
		email: 'alice@example.com',
	},
	{
		id: 'user-2',
		name: 'Bob',
		role: 'Product manager',
		email: 'bob@example.com',
	},
	{
		id: 'user-3',
		name: 'Carol',
		role: 'Designer',
		email: 'carol@example.com',
	},
];

const getUserId = (user: User) => user.id;
const getUserName = (user: User) => user.name;
const getTypeaheadLabel = (user: User) => (user.id === 2 ? 'Zebra' : 'Yak');

const userItems = Combobox.createItems(users, {
	getValue: (user) => user.id,
	getLabel: (user) => user.name,
});

interface Person {
	id: string;
	name: string;
}

// Created once and reused by more than one root, the way a module-scope collection is.
const sharedPersonItems = Combobox.createItems([] as Person[], {
	getValue: (person: Person) => person.id,
	getLabel: (person: Person) => person.name,
});

describe('Combobox.createItems', () => {
	const { render } = createRenderer();

	describe('collection', () => {
		it('rejects an items object that is not a collection', async () => {
			const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

			try {
				await expect(
					render(svelte`
        	<Combobox.Root items={{ a: 'A' } as any} />
        `),
				).rejects.toThrow(/not a collection/);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it('treats undefined data as the absence of items rather than as an empty list', async () => {
			const pendingItems = Combobox.createItems(undefined as User[] | undefined, {
				getValue: getUserId,
				getLabel: getUserName,
			});

			// Externally supplied results are rendered rather than filtered away by an items prop that
			// holds nothing.
			await render(
				svelte`
        	<script lang="ts"> let { pendingItems, users } = $props(); </script>
        	<Combobox.Root items={pendingItems} filteredItems={users} defaultValue={2} defaultOpen>
        		<Combobox.Input />
        		<Combobox.List>
        			{#snippet item(user: any)}
        				<Combobox.Item value={user.id}>
        					{user.name}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { pendingItems, users } },
			);

			expect(screen.getAllByRole('option')).toHaveLength(users.length);
		});
	});

	describe('integration', () => {
		it('uses the derived value for selection and resolves the label while closed', async () => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultOpen onValueChange={onValueChange}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, onValueChange } });

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('Bob');
		});

		// Closes the use case from https://github.com/mui/base-ui/issues/5228
		it('supports rich API-loaded items with primitive ID values end to end', async () => {
			let resolveAssignment = (_response: AssignmentResponse) => {};
			const assignmentRequest = new Promise<AssignmentResponse>((resolve) => {
				resolveAssignment = resolve;
			});
			const api = {
				loadAssignment: vi.fn(() => assignmentRequest),
				saveAssignee: vi.fn(async (_assigneeId: string | null) => {}),
			};

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { api } = $props();
      		let assignment = $state.raw<any>(undefined);
      		const setAssignment = (next: any) => { assignment = typeof next === 'function' ? next(assignment) : next; };
      		$effect(() => {
      		let cancelled = false;
      		void api.loadAssignment().then((response) => {
      		if (!cancelled) {
      		setAssignment(response);
      		}
      		});
      		
      		return () => {
      		cancelled = true;
      		};
      		}); /* PORT-TODO: effect deps [] */
      		const items = $derived.by(() =>
      		Combobox.createItems(assignment?.users, {
      		getValue: (user) => user.id,
      		getLabel: (user) => user.name,
      		}));
      	</script>
      	<Combobox.Root items={items} value={assignment?.assigneeId ?? null} onValueChange={(assigneeId) => {
              setAssignment((current) => (current ? { ...current, assigneeId } : current));
              void api.saveAssignee(assigneeId);
            }} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(user: any)}
      							<Combobox.Item value={user.id}>
      								<strong>
      									{user.name}
      								</strong>
      								<span>
      									{user.role}
      								</span>
      								<span>
      									{user.email}
      								</span>
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { api } });
			const input = screen.getByTestId<HTMLInputElement>('input');

			expect(screen.queryByRole('option')).toBe(null);

			await act(async () => {
				resolveAssignment({
					users: apiUsers,
					assigneeId: 'user-2',
				});
			});

			const bob = await screen.findByRole('option', { name: /Bob/ });

			expect(input).toHaveValue('Bob');
			expect(bob).toHaveAttribute('aria-selected', 'true');
			expect(bob).toHaveTextContent('Product manager');
			expect(bob).toHaveTextContent('bob@example.com');

			await user.clear(input);
			await user.type(input, 'car');

			const carol = screen.getByRole('option', { name: /Carol/ });
			expect(screen.queryByRole('option', { name: /Bob/ })).toBe(null);
			expect(carol).toHaveTextContent('Designer');
			expect(carol).toHaveTextContent('carol@example.com');

			await user.click(carol);

			expect(api.saveAssignee).toHaveBeenCalledWith('user-3');
			expect(input).toHaveValue('Carol');
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

			await user.click(input);

			expect(await screen.findByRole('option', { name: /Carol/ })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});

		// Covers the paginated async-search use case from
		// https://github.com/mui/base-ui/issues/3818.
		it('keeps separately fetched selected metadata outside paginated search results', async () => {
			interface Employee {
				id: string;
				name: string;
				department: string;
			}

			const selectedEmployee: Employee = {
				id: 'employee-100000',
				name: 'Grace Hopper',
				department: 'Platform',
			};
			const firstPage: Employee[] = [
				{ id: 'employee-1', name: 'Ada Lovelace', department: 'Research' },
				{ id: 'employee-2', name: 'Alan Turing', department: 'Security' },
			];
			const pageContainingSelection: Employee[] = [
				// A search endpoint can return a different object for the same selected ID.
				{ id: 'employee-100000', name: 'Grace Hopper', department: 'Platform' },
				{ id: 'employee-3', name: 'Margaret Hamilton', department: 'Flight software' },
			];
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { selectedEmployee, onValueChange, ...props } = $props();
      		const knownEmployees = $derived.by(() => [
      		selectedEmployee,
      		...props.searchResults.filter((employee) => employee.id !== selectedEmployee.id),
      		]);
      		const items = $derived.by(() =>
      		Combobox.createItems(knownEmployees, {
      		getValue: (employee) => employee.id,
      		getLabel: (employee) => employee.name,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={props.searchResults} value={selectedEmployee.id} onValueChange={onValueChange} defaultOpen>
      		<Combobox.Input />
      		<span data-testid="selected-value">
      			<Combobox.Value />
      		</span>
      		<Combobox.List>
      			{#snippet item(employee: any)}
      				<Combobox.Item value={employee.id}>
      					<strong>
      						{employee.name}
      					</strong>
      					<span>
      						{employee.department}
      					</span>
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { setProps, user } = await render(App, {
				props: { searchResults: firstPage, selectedEmployee, onValueChange },
			});
			const input = screen.getByRole('combobox');

			expect(input).toHaveValue('Grace Hopper');

			await user.click(input);
			await user.keyboard('{Control>}a{/Control}a');

			expect(screen.queryByRole('option', { name: /Grace Hopper/ })).toBe(null);
			expect(screen.getAllByRole('option')).toHaveLength(2);
			onValueChange.mockClear();

			await setProps({ searchResults: pageContainingSelection });

			const visibleSelection = screen.getAllByRole('option', { name: /Grace Hopper/ });
			expect(visibleSelection).toHaveLength(1);
			expect(visibleSelection[0]).toHaveAttribute('aria-selected', 'true');

			await setProps({ searchResults: firstPage });

			expect(screen.queryByRole('option', { name: /Grace Hopper/ })).toBe(null);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(screen.getByTestId('selected-value')).toHaveTextContent('Grace Hopper');
		});

		it('falls back to the raw selected ID when API results are cleared', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { apiUsers } = $props();
      		let results = $state.raw<any[] | undefined>(apiUsers);
      		const setResults = (next: any) => { results = typeof next === 'function' ? next(results) : next; };
      		let assigneeId = $state.raw<string | null>(null);
      		const setAssigneeId = (next: any) => { assigneeId = typeof next === 'function' ? next(assigneeId) : next; };
      		const items = $derived.by(() =>
      		Combobox.createItems(results, {
      		getValue: (user) => user.id,
      		getLabel: (user) => user.name,
      		}));
      	</script>
      	<Combobox.Root items={items} value={assigneeId} onValueChange={(nextAssigneeId) => {
              setAssigneeId(nextAssigneeId);
              setResults(undefined);
            }} defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(user: any)}
      							<Combobox.Item value={user.id}>
      								{user.name}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { apiUsers } });
			const input = screen.getByRole('combobox');

			await user.click(screen.getByRole('option', { name: 'Carol' }));

			expect(input).toHaveValue('user-3');
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
		});

		it('keeps nullish entries out of the accessors and out of filtered results', async () => {
			// A hole in otherwise well-typed data, which is how it reaches a collection in practice.
			const sourceItems = [null, users[0]] as unknown as User[];
			const getValue = vi.fn((user: User) => user.id);

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { sourceItems, getValue, getUserName, users } = $props();
      		const items = $derived(Combobox.createItems(sourceItems, {
      		getValue,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={[users[0]]} defaultValue={1} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any | null)}
      				{#if user}
      					<Combobox.Item value={user.id}>
      						{user.name}
      					</Combobox.Item>
      				{/if}
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { sourceItems, getValue, getUserName, users } });

			expect(screen.getByTestId('input')).toHaveValue('Alice');

			// A hole reaches the render callback while there is no query, exactly as it does for a
			// plain `items` array, but it is dropped as soon as filtering runs.
			await user.type(screen.getByTestId('input'), 'a');

			expect(screen.getAllByRole('option')).toHaveLength(1);
			expect(screen.getByRole('option', { name: 'Alice' })).not.toBe(null);
			expect(getValue.mock.calls.every(([item]) => item != null)).toBe(true);
		});

		it('treats a non-array items field as item data rather than as a group', async () => {
			const onValueChange = vi.fn();
			// Only an actual `items` array marks a group; unrelated or optional fields stay item data.
			const records = [
				{ id: 1, name: 'Alice', items: undefined },
				{ id: 2, name: 'Bob', items: 3 },
			];
			const recordItems = Combobox.createItems(records, {
				getValue: (record) => record.id,
				getLabel: (record) => record.name,
			});

			const App = svelte`
      	<script lang="ts">
      		let { recordItems, onValueChange } = $props();
      	</script>
      	<Combobox.Root items={recordItems} defaultOpen onValueChange={onValueChange}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(record: (typeof records)[number])}
      				<Combobox.Item value={record.id}>
      					{record.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { recordItems, onValueChange } });

			expect(screen.getAllByRole('option')).toHaveLength(2);

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect(screen.getByTestId('input')).toHaveValue('Bob');
		});

		it('treats an array-valued items field as a group when its declared type is unknown', async () => {
			interface BroadRecord {
				id: string;
				items: unknown;
			}

			const records: BroadRecord[] = [{ id: 'people', items: [users[0]] }];
			// @ts-expect-error A broad `items` field is rejected because its runtime value may be an array.
			const items = Combobox.createItems(records, {
				getValue: (user: User) => user.id,
				getLabel: (user: User) => user.name,
			});

			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} defaultValue={1}>
        		<Combobox.Input data-testid="input" />
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			expect(screen.getByTestId('input')).toHaveValue('Alice');
		});

		it('renders a sentinel item for the empty selection like any other item', async () => {
			const withSentinel = [{ id: 'none', name: 'None' }, ...apiUsers];
			const items = Combobox.createItems(withSentinel, {
				getValue: (item) => item.id,
				getLabel: (item) => item.name,
			});

			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} defaultValue="none">
        		<Combobox.Input data-testid="input" />
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			expect(screen.getByTestId('input')).toHaveValue('None');
		});

		it('resolves the label of an initially selected value', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultValue={3}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems } });

			expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('Carol');
		});

		it('renders an empty list while the data is undefined and fills in once it loads', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { getUserId, getUserName, ...props } = $props();
      		const items = $derived(Combobox.createItems(props.data, {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, {
				props: { data: undefined, getUserId, getUserName },
			});

			expect(screen.queryAllByRole('option')).toHaveLength(0);

			await setProps({ data: users });

			expect(screen.getAllByRole('option')).toHaveLength(3);
		});

		it('resolves and degrades the selected label as the data loads and shrinks', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { getUserId, getUserName, ...props } = $props();
      		const items = $derived(Combobox.createItems(props.data, {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} defaultValue={3}>
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, {
				props: { data: undefined, getUserId, getUserName },
			});

			expect(screen.getByTestId('input')).toHaveValue('3');

			await setProps({ data: users });

			expect(screen.getByTestId('input')).toHaveValue('Carol');

			await setProps({ data: [users[0]] });

			expect(screen.getByTestId('input')).toHaveValue('3');
		});

		it('highlights an initially selected derived value when opened', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultValue={3}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(user: any)}
      							<Combobox.Item value={user.id}>
      								{user.name}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems } });

			await user.click(screen.getByTestId('input'));

			expect(await screen.findByRole('option', { name: 'Carol' })).toHaveAttribute(
				'data-highlighted',
			);
		});

		it('highlights an initially selected derived value on mount when inline', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} inline open defaultValue={3}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems } });

			const input = screen.getByTestId('input');
			const carol = screen.getByRole('option', { name: 'Carol' });

			await waitFor(() => expect(carol).toHaveAttribute('data-highlighted'));
			expect(input).toHaveAttribute('aria-activedescendant', carol.id);
		});

		it('renders the selected label via Combobox.Value', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultValue={1}>
      		<Combobox.Input />
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems } });

			expect(screen.getByTestId('value')).toHaveTextContent('Alice');
		});

		it('filters items by their derived labels', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems } });

			await user.type(screen.getByTestId('input'), 'bo');

			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
		});

		it('keeps filtering on the collection label when itemToStringLabel is provided', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} itemToStringLabel={(id: number) => 'User ' + (id)} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems } });

			await user.type(screen.getByTestId('input'), 'bo');

			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
		});

		it('falls back to itemToStringLabel only for values the collection cannot resolve', async () => {
			// The prop covers what the data is missing; items the collection owns keep their `getLabel`
			// result, so a cache only has to know about the values that left the data.
			const labelCache = new Map([[99, 'Archived user']]);

			const App = svelte`
      	<script lang="ts">
      		let { userItems, labelCache, ...props } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} value={props.value} itemToStringLabel={(id: number) => labelCache.get(id) ?? 'User ' + (id)}>
      		<Combobox.Input data-testid="input" />
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, { props: { value: 2, userItems, labelCache } });

			expect(screen.getByTestId('input')).toHaveValue('Bob');
			expect(screen.getByTestId('value')).toHaveTextContent('Bob');

			await setProps({ value: 99 });

			expect(screen.getByTestId('input')).toHaveValue('Archived user');
			expect(screen.getByTestId('value')).toHaveTextContent('Archived user');
		});

		it('uses the root locale for filtering', async () => {
			const cities = ['Isparta', 'İzmir'];

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { cities } = $props();
      		const items = $derived(Combobox.createItems(cities, {
      		getValue: (city) => city,
      		getLabel: (city) => city,
      		}));
      	</script>
      	<Combobox.Root items={items} locale="tr" defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(city: string)}
      				<Combobox.Item value={city}>
      					{city}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { cities } });

			await user.type(screen.getByTestId('input'), 'i');

			expect(screen.queryByRole('option', { name: 'Isparta' })).toBe(null);
			expect(screen.getByRole('option', { name: 'İzmir' })).not.toBe(null);
		});

		// DIVERGENCE: the label accessor reads a plain test variable that React picks up because the
		// `locale` prop change re-renders the root and recomputes every label. Svelte recomputes the
		// selected label only when what it read changes (items, value, or reactive state the accessor
		// reads), and a `locale` change does not touch the label (DIVERGENCES.md, Combobox).
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('updates a selected label when a stable accessor returns a new result', async () => {
			let language: 'en' | 'es' = 'en';
			const items = Combobox.createItems(users, {
				getValue: getUserId,
				getLabel: (user) => (language === 'es' && user.id === 1 ? 'Alicia' : user.name),
			});

			const App = svelte`
      	<script lang="ts">
      		let { items, ...props } = $props();
      	</script>
      	<Combobox.Root items={items} defaultValue={1} locale={props.language}>
      		<Combobox.Input data-testid="input" />
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      		<Combobox.Trigger>Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(user: any)}
      							<Combobox.Item value={user.id}>
      								{user.name}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { setProps, user } = await render(App, { props: { language: 'en', items } });
			const input = screen.getByTestId('input');

			expect(input).toHaveValue('Alice');
			expect(screen.getByTestId('value')).toHaveTextContent('Alice');

			language = 'es';
			await setProps({ language: 'es' });

			expect(input).toHaveValue('Alicia');
			expect(screen.getByTestId('value')).toHaveTextContent('Alicia');

			await user.click(screen.getByRole('button', { name: 'Open' }));

			expect(await screen.findAllByRole('option')).toHaveLength(users.length);
		});

		it('resolves a value that only a custom comparer matches from the collection', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserName } = $props();
      		const items = $derived(Combobox.createItems(users, {
      		getValue: (user) => user.name.toLowerCase(),
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={[users[0]]} defaultValue="BOB" isItemEqualToValue={(item, value) => item.toLowerCase() === value.toLowerCase()} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.name.toLowerCase()}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			await render(App, { props: { users, getUserName } });

			expect(screen.getAllByRole('option')).toHaveLength(users.length);
			expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');
			expect(screen.getByTestId('input')).toHaveValue('Bob');
		});

		it('passes source items to a custom root filter', async () => {
			const filter = vi.fn((user: User) => user.id === 2);

			const App = svelte`
      	<script lang="ts">
      		let { userItems, filter } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} filter={filter} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, filter } });

			await user.type(screen.getByTestId('input'), 'x');

			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
			expect(filter.mock.calls.every(([item]) => users.includes(item))).toBe(true);
			expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
		});

		it('labels a derived selection when useFilter receives its value', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserId } = $props();
      		const items = $derived(Combobox.createItems(users, {
      		getValue: getUserId,
      		getLabel: (user) => user.name.trim(),
      		}));
      		const filter = $derived(Combobox.useFilter({ value: 2 }).contains);
      	</script>
      	<Combobox.Root items={items} filter={filter} defaultValue={2} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { users, getUserId } });

			const input = screen.getByTestId('input');
			await user.clear(input);
			await user.type(input, 'ali');

			expect(screen.getByRole('option', { name: 'Alice' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'Bob' })).toBe(null);
		});

		it('lets a custom root filter match source fields that are neither the value nor the label', async () => {
			interface Contact {
				id: number;
				name: string;
				email: string;
			}

			const contacts: Contact[] = [
				{ id: 1, name: 'Alice', email: 'alice@example.com' },
				{ id: 2, name: 'Bob', email: 'bob@other.com' },
			];

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { contacts } = $props();
      		const items = $derived(Combobox.createItems(contacts, {
      		getValue: (contact) => contact.id,
      		getLabel: (contact) => contact.name,
      		}));
      	</script>
      	<Combobox.Root items={items} filter={(contact, query) => contact.email.includes(query)} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(contact: any)}
      				<Combobox.Item value={contact.id}>
      					{contact.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { contacts } });

			await user.type(screen.getByTestId('input'), 'other.com');

			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
		});

		it('labels a selected value that is not in the collection as itself', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserId } = $props();
      		const items = $derived(Combobox.createItems(users, {
      		getValue: getUserId,
      		getLabel: (user) => user.name.toUpperCase(),
      		}));
      	</script>
      	<Combobox.Root items={items} defaultValue={99}>
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			await render(App, { props: { users, getUserId } });

			expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('99');
		});

		it('uses the default label fallback outside the collection', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserId, getUserName } = $props();
      		const items = $derived(Combobox.createItems<any, number | string>(users, {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} defaultValue="New tag">
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			await render(App, { props: { users, getUserId, getUserName } });

			expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('New tag');
		});

		it('uses derived labels for closed trigger typeahead', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserId, getTypeaheadLabel } = $props();
      		const items = $derived(Combobox.createItems(users, {
      		getValue: getUserId,
      		getLabel: getTypeaheadLabel,
      		}));
      	</script>
      	<Combobox.Root items={items}>
      		<Combobox.Trigger data-testid="trigger">
      			<Combobox.Value />
      		</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(user: any)}
      							<Combobox.Item value={user.id}>
      								{user.name}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { users, getUserId, getTypeaheadLabel } });
			const trigger = screen.getByTestId('trigger');

			act(() => {
				trigger.focus();
			});
			await user.keyboard('z');

			expect(trigger).toHaveTextContent('Zebra');
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('does not stringify null when no value is selected', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} itemToStringLabel={(id) => 'User ' + (id)}>
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems } });

			expectEmptyDOMElement(screen.getByTestId('value'));
		});

		it('does not treat source value fields as derived selections', async () => {
			const sourceItems = [{ id: 1, value: null, label: 'No discount' }];

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { sourceItems } = $props();
      		const items = $derived(Combobox.createItems(sourceItems, {
      		getValue: (item) => item.id,
      		getLabel: (item) => item.label,
      		}));
      	</script>
      	<Combobox.Root items={items}>
      		<span data-testid="placeholder">
      			<Combobox.Value placeholder="Choose an option" />
      		</span>
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			await render(App, { props: { sourceItems } });

			expect(screen.getByTestId('placeholder')).toHaveTextContent('Choose an option');
			expectEmptyDOMElement(screen.getByTestId('value'));
		});

		it('toggles derived values in multiple mode', async () => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} multiple onValueChange={onValueChange} defaultOpen>
      		<Combobox.Input />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, onValueChange } });

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toEqual([2]);
			expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');

			await user.click(screen.getByRole('option', { name: 'Carol' }));

			expect(onValueChange.mock.lastCall?.[0]).toEqual([2, 3]);

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toEqual([3]);
			expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'false');
		});

		it('serializes derived values in multiple mode', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} multiple name="users" defaultValue={[1, 2]} />
      `;

			await render(App, { props: { userItems } });

			expect(screen.getByDisplayValue('1')).toHaveAttribute('name', 'users');
			expect(screen.getByDisplayValue('2')).toHaveAttribute('name', 'users');
		});

		it('serializes a derived value in single mode', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} name="user" defaultValue={2} />
      `;

			await render(App, { props: { userItems } });

			expect(screen.getByDisplayValue('2')).toHaveAttribute('name', 'user');
		});

		it('serializes the derived value with itemToStringValue', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} name="user" defaultValue={2} itemToStringValue={(id) => 'user-' + (id)} />
      `;

			await render(App, { props: { userItems } });

			expect(screen.getByDisplayValue('user-2')).toHaveAttribute('name', 'user');
		});

		it.each([
			['the serialized derived value', '2'],
			['a derived label', 'Bob'],
		])('matches browser autofill against %s', async (_, autofilledValue) => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} name="user" onValueChange={onValueChange}>
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems, onValueChange } });

			fireEvent.input(
				screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'user')!,
				{ target: { value: autofilledValue } },
			);
			await flushMicrotasks();

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect(screen.getByTestId('input')).toHaveValue('Bob');
		});

		it('passes the derived value to the Combobox.Value render prop', async () => {
			const renderValue = vi.fn((itemValue: number | null) => String(itemValue));

			const App = svelte`
      	<script lang="ts">
      		let { userItems, renderValue } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultValue={2}>
      		<span data-testid="value">
      			<Combobox.Value>
      				{#snippet children(itemValue)}{renderValue(itemValue)}{/snippet}
      			</Combobox.Value>
      		</span>
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems, renderValue } });

			expect(renderValue).toHaveBeenCalledWith(2);
			expect(screen.getByTestId('value')).toHaveTextContent('2');
		});

		it('renders every selected label via Combobox.Value in multiple mode', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { userItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} multiple defaultValue={[1, 2]}>
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			await render(App, { props: { userItems } });

			expect(screen.getByTestId('value')).toHaveTextContent('Alice, Bob');
		});

		it('labels a selection that arrives together with its externally filtered item', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { ...props } = $props();
      		const items = $derived.by(() =>
      		Combobox.createItems([] as any[], {
      		getValue: (apiUser: any) => apiUser.id,
      		getLabel: (apiUser: any) => apiUser.name,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={props.results} value={props.value}>
      		<Combobox.Input data-testid="input" />
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			// One response carries both the result window and the persisted selection, so the label is
			// resolved in the same commit that first projects the item it comes from.
			const { setProps } = await render(App, { props: { results: [], value: null } });

			await setProps({ results: [apiUsers[0]], value: 'user-1' });

			expect(screen.getByTestId('input')).toHaveValue('Alice');
			expect(screen.getByTestId('value')).toHaveTextContent('Alice');
		});

		it('re-labels an unchanged selection when its item arrives in a later external window', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { ...props } = $props();
      		const items = $derived.by(() =>
      		Combobox.createItems([] as any[], {
      		getValue: (apiUser: any) => apiUser.id,
      		getLabel: (apiUser: any) => apiUser.name,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={props.results} value="user-1">
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, { props: { results: [] } });

			// Nothing can resolve the label yet, so it degrades to the raw value.
			expect(screen.getByTestId('input')).toHaveValue('user-1');

			await setProps({ results: [apiUsers[0]] });

			expect(screen.getByTestId('input')).toHaveValue('Alice');
		});

		it('labels a defaultValue whose item only exists in the externally filtered window', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { apiUsers } = $props();
      		const items = $derived.by(() =>
      		Combobox.createItems([] as any[], {
      		getValue: (apiUser: any) => apiUser.id,
      		getLabel: (apiUser: any) => apiUser.name,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={apiUsers} defaultValue="user-1">
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			// The initial input value is derived on the first render, before anything else reads a
			// label from the collection.
			await render(App, { props: { apiUsers } });

			expect(screen.getByTestId('input')).toHaveValue('Alice');
		});

		it('uses the custom comparer to label a value from the externally filtered window', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserName } = $props();
      		const items = $derived(Combobox.createItems([users[0]], {
      		getValue: (user) => user.name.toLowerCase(),
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={[users[1]]} defaultValue="BOB" isItemEqualToValue={(item, value) => item.toLowerCase() === value.toLowerCase()} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.name.toLowerCase()}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			await render(App, { props: { users, getUserName } });

			expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');
			expect(screen.getByTestId('input')).toHaveValue('Bob');
		});

		it('keeps an external result visible when the selected item is absent from known data', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { apiUsers } = $props();
      		const items = $derived.by(() =>
      		Combobox.createItems([apiUsers[1]], {
      		getValue: (apiUser: any) => apiUser.id,
      		getLabel: (apiUser: any) => apiUser.name,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={[apiUsers[0]]} defaultValue="user-1" defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(apiUser: any)}
      				<Combobox.Item value={apiUser.id}>
      					{apiUser.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			await render(App, { props: { apiUsers } });

			expect(screen.getByTestId('input')).toHaveValue('Alice');
			expect(screen.getByRole('option', { name: 'Alice' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'Bob' })).toBe(null);
		});

		it('projects externally filtered source items into the derived value domain', async () => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, users, onValueChange } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} filteredItems={[users[2]]} defaultOpen onValueChange={onValueChange}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, users, onValueChange } });

			expect(screen.getAllByRole('option')).toHaveLength(1);

			await user.click(screen.getByRole('option', { name: 'Carol' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(3);
		});

		it('degrades the label of an externally filtered item after its window is gone', async () => {
			const externalUser = { id: 99, name: 'External user' };

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserId, getUserName, ...props } = $props();
      		const items = $derived.by(() =>
      		Combobox.createItems(users.slice(0, 1), {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={props.results} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { setProps, user } = await render(App, {
				props: { results: [externalUser], users, getUserId, getUserName },
			});

			await user.click(screen.getByRole('option', { name: 'External user' }));

			expect(screen.getByTestId('input')).toHaveValue('External user');

			// Nothing from a past window is remembered: keep the item in the data or supply
			// `itemToStringLabel` to keep the label.
			await setProps({ results: [] });

			expect(screen.getByTestId('input')).toHaveValue('99');
		});

		it('relabels a borrowed value when a later window carries a fresher item', async () => {
			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { users, getUserId, getUserName, ...props } = $props();
      		const items = $derived.by(() =>
      		Combobox.createItems(users.slice(0, 1), {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} filteredItems={props.results} value={99}>
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, {
				props: { results: [{ id: 99, name: 'Ann' }], users, getUserId, getUserName },
			});

			expect(screen.getByTestId('input')).toHaveValue('Ann');

			// The same record comes back renamed: the label must follow the newer item, not the first
			// one the collection happened to borrow.
			await setProps({ results: [{ id: 99, name: 'Anna' }] });

			expect(screen.getByTestId('input')).toHaveValue('Anna');
		});

		it('resolves each root against its own external window when the collection is shared', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { sharedPersonItems, ...props } = $props();
      	</script>
      	<Combobox.Root items={sharedPersonItems} filteredItems={props.resultsA} value="user-1">
      		<Combobox.Input data-testid="input-a" />
      	</Combobox.Root>
      	<Combobox.Root items={sharedPersonItems} filteredItems={[{ id: 'user-1', name: 'Alicia' }]} value="user-1">
      		<Combobox.Input data-testid="input-b" />
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, {
				props: { resultsA: [{ id: 'user-1', name: 'Alice' }], sharedPersonItems },
			});

			expect(screen.getByTestId('input-a')).toHaveValue('Alice');
			expect(screen.getByTestId('input-b')).toHaveValue('Alicia');

			// Window items never touch the shared collection: with its own window gone, the first root
			// degrades to the raw value rather than picking up the label from the sibling's window.
			await setProps({ resultsA: [] });

			expect(screen.getByTestId('input-a')).toHaveValue('user-1');
			expect(screen.getByTestId('input-b')).toHaveValue('Alicia');
		});

		it('labels multiple selected values from the current external window', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { sharedPersonItems, ...props } = $props();
      	</script>
      	<Combobox.Root multiple items={sharedPersonItems} filteredItems={props.results} value={['user-1', 'user-2']}>
      		<Combobox.Input data-testid="input" />
      		<span data-testid="value">
      			<Combobox.Value />
      		</span>
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, {
				props: {
					results: [
						{ id: 'user-1', name: 'Alice' },
						{ id: 'user-2', name: 'Bob' },
					],
					sharedPersonItems,
				},
			});

			expect(screen.getByTestId('value')).toHaveTextContent('Alice, Bob');

			// Each selected value degrades independently when its item leaves the window.
			await setProps({ results: [{ id: 'user-2', name: 'Bob' }] });

			expect(screen.getByTestId('value')).toHaveTextContent('user-1, Bob');
		});

		// PENDING(ssr-harness): needs a renderToString helper in tests/utils (server-compiled
		// components rendered to a string and mounted into the document).
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('resolves a server-rendered defaultValue label from the external window', () => {
			renderToString(
				svelte`
        	<script lang="ts"> let { sharedPersonItems } = $props(); </script>
        	<Combobox.Root items={sharedPersonItems} filteredItems={[{ id: 'user-1', name: 'Alice' }]} defaultValue="user-1">
        		<Combobox.Input data-testid="input" />
        	</Combobox.Root>
        `,
				{ props: { sharedPersonItems } },
			);

			expect(screen.getByTestId('input')).toHaveValue('Alice');
		});

		it('opens a reordered external list at the selected value in rendered-list coordinates', async () => {
			const onItemHighlighted = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, users, onItemHighlighted } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} filteredItems={[users[2], users[0]]} multiple defaultValue={[1]} onItemHighlighted={onItemHighlighted}>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(user: any)}
      							<Combobox.Item value={user.id}>
      								{user.name}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, users, onItemHighlighted } });

			await user.click(screen.getByRole('combobox'));

			const alice = await screen.findByRole('option', { name: 'Alice' });
			const carol = screen.getByRole('option', { name: 'Carol' });
			await waitFor(() => expect(alice).toHaveAttribute('data-highlighted'));
			expect(carol).not.toHaveAttribute('data-highlighted');
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe(1);
		});

		it('resolves virtualized collection items to their derived value', async () => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} virtualized defaultOpen onValueChange={onValueChange}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, onValueChange } });

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
		});

		it.each([
			{ derivedValue: 0, label: 'Zero' },
			{ derivedValue: '', label: 'Empty string' },
			{ derivedValue: false, label: 'False' },
			{ derivedValue: 10n, label: 'Bigint' },
		] as const)('resolves $label as a primitive selection', async ({ derivedValue, label }) => {
			const sourceItems = [{ value: derivedValue, label }];
			const items = Combobox.createItems(sourceItems, {
				getValue: (item) => item.value,
				getLabel: (item) => item.label,
			});

			await render(
				svelte`
        	<script lang="ts"> let { items, derivedValue } = $props(); </script>
        	<Combobox.Root items={items} defaultValue={derivedValue} name="choice" defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<span data-testid="value">
        			<Combobox.Value placeholder="Pick one" />
        		</span>
        		<Combobox.List>
        			{#snippet item(item)}
        				<Combobox.Item value={item.value}>
        					{item.label}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { items, derivedValue } },
			);

			expect(screen.getByTestId('input')).toHaveValue(label);
			expect(screen.getByTestId('value')).toHaveTextContent(label);
			expect(screen.getByRole('option', { name: label })).toHaveAttribute('aria-selected', 'true');
			expect(document.querySelector('input[name="choice"]')).toHaveValue(String(derivedValue));
		});

		it('resolves a duplicated derived value to the same label regardless of lookup order', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			const duplicated = [
				{ id: 1, name: 'First' },
				{ id: 2, name: 'Bob' },
				{ id: 1, name: 'Clone' },
				{ id: 2, name: 'Copy' },
			];

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { duplicated, getUserId, getUserName, ...props } = $props();
      		const items = $derived(Combobox.createItems(duplicated, {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} value={props.value}>
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			try {
				// Resolving an absent value first exercises the fallback path, which must not change what
				// the duplicated value resolves to: the first occurrence always wins.
				const { setProps } = await render(App, {
					props: { value: 99, duplicated, getUserId, getUserName },
				});
				await setProps({ value: 1 });

				expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('First');
				expect(consoleErrorSpy.mock.calls).toEqual(
					expect.arrayContaining([
						[expect.stringContaining('Two items passed to createItems() derived the value 1')],
						[expect.stringContaining('Two items passed to createItems() derived the value 2')],
					]),
				);
			} finally {
				consoleErrorSpy.mockRestore();
			}
		});

		it('selects the derived value with the keyboard', async () => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} onValueChange={onValueChange}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, onValueChange } });

			const input = screen.getByTestId('input');
			await user.click(input);
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			expect(onValueChange.mock.lastCall?.[0]).toBe(1);
		});

		it('resolves externally virtualized item indexes and callbacks in the derived value domain', async () => {
			const onValueChange = vi.fn();
			const onItemHighlighted = vi.fn();

			const VirtualizedItems = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		const filteredItemsContext = Combobox.useFilteredItems<any>();
      		const filteredItems = $derived(filteredItemsContext.filteredItems);
      	</script>
      	{#each filteredItems.slice(0, 1) as user (user.id)}
      		<Combobox.Item value={user.id}>
      			{user.name}
      		</Combobox.Item>
      	{/each}
      `;

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange, onItemHighlighted, VirtualizedItems } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} virtualized defaultOpen onValueChange={onValueChange} onItemHighlighted={onItemHighlighted}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			<VirtualizedItems />
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, {
				props: { userItems, onValueChange, onItemHighlighted, VirtualizedItems },
			});

			await user.type(screen.getByTestId('input'), 'bo');
			await user.keyboard('{ArrowDown}');

			expect(onItemHighlighted.mock.lastCall?.[0]).toBe(2);

			await user.keyboard('{Enter}');

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
		});

		it('uses explicit item values in the derived value domain', async () => {
			const onValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { userItems, onValueChange, users } = $props();
      		const items = $derived(userItems);
      	</script>
      	<Combobox.Root items={items} defaultOpen onValueChange={onValueChange}>
      		<Combobox.Input />
      		<Combobox.List>
      			{#each users as user (user.id)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/each}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { userItems, onValueChange, users } });

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
		});

		it('stops filtering when the limit is reached', async () => {
			const manyUsers = Array.from({ length: 100 }, (_, id) => ({ id, name: `Alice ${id}` }));
			const filter = vi.fn((user: User) => user.id >= 0);

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { manyUsers, getUserId, getUserName, filter } = $props();
      		const items = $derived(Combobox.createItems(manyUsers, {
      		getValue: getUserId,
      		getLabel: getUserName,
      		}));
      	</script>
      	<Combobox.Root items={items} filter={filter} limit={2} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { manyUsers, getUserId, getUserName, filter } });
			filter.mockClear();

			await user.type(screen.getByTestId('input'), 'a');

			expect(screen.getAllByRole('option')).toHaveLength(2);
			expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([0, 1]));
		});
	});

	describe('lazy normalization', () => {
		it('does not call the accessors when creating a flat collection', () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);

			Combobox.createItems(users, { getValue, getLabel });

			expect(getValue).not.toHaveBeenCalled();
			expect(getLabel).not.toHaveBeenCalled();
		});

		it('does not call the accessors when creating a grouped collection', () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);

			const groups = [{ value: 'Team', items: users }];
			Combobox.createItems(groups, { getValue, getLabel });

			expect(getValue).not.toHaveBeenCalled();
			expect(getLabel).not.toHaveBeenCalled();
		});

		it('only projects the leaf items of the data', async () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);
			const collection = Combobox.createItems(users, { getValue, getLabel });

			const App = svelte`
      	<script lang="ts">
      		let { collection } = $props();
      	</script>
      	<Combobox.Root items={collection} defaultValue={3} defaultOpen>
      		<Combobox.Input data-testid="input" />
      		<Combobox.List>
      			{#snippet item(user: any)}
      				<Combobox.Item value={user.id}>
      					{user.name}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { collection } });

			expect(screen.getByTestId('input')).toHaveValue('Carol');
			expect(new Set(getValue.mock.calls.map(([item]) => item))).toEqual(new Set(users));

			await user.clear(screen.getByTestId('input'));
			await user.type(screen.getByTestId('input'), 'car');

			expect(screen.getByRole('option', { name: 'Carol' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(new Set(getValue.mock.calls.map(([item]) => item))).toEqual(new Set(users));
		});

		it('resolves labels only for the values that need them', async () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);
			const collection = Combobox.createItems(users, { getValue, getLabel });

			const App = svelte`
      	<script lang="ts">
      		let { collection } = $props();
      	</script>
      	<Combobox.Root items={collection} defaultValue={3}>
      		<Combobox.Input data-testid="input" />
      	</Combobox.Root>
      `;

			await render(App, { props: { collection } });

			expect(screen.getByTestId('input')).toHaveValue('Carol');
			expect(new Set(getLabel.mock.calls.map(([item]) => item))).toEqual(new Set([users[2]]));
		});
	});

	describe('grouped items', () => {
		interface Team {
			value: string;
			items: User[];
		}

		const teams: Team[] = [
			{ value: 'Engineering', items: [users[0], users[1]] },
			{ value: 'Design', items: [users[2]] },
		];

		const GroupedApp = svelte`
    	<script lang="ts">
    		import { Combobox } from '../../../src/index.js';
    		let { teams, getUserId, getUserName, ...props } = $props();
    		const items = $derived(Combobox.createItems(teams, {
    		getValue: getUserId,
    		getLabel: getUserName,
    		}));
    	</script>
    	<Combobox.Root items={items} {...props}>
    		<Combobox.Input data-testid="input" />
    		<Combobox.List>
    			{#snippet item(group: any)}
    				<Combobox.Group items={group.items}>
    					<Combobox.GroupLabel>
    						{group.value}
    					</Combobox.GroupLabel>
    					<Combobox.Collection>
    						{#snippet children(user: any)}
    							<Combobox.Item value={user.id}>
    								{user.name}
    							</Combobox.Item>
    						{/snippet}
    					</Combobox.Collection>
    				</Combobox.Group>
    			{/snippet}
    		</Combobox.List>
    	</Combobox.Root>
    `;

		it('uses the derived value for selection and resolves the label while closed', async () => {
			const onValueChange = vi.fn();

			const { user } = await render(GroupedApp, {
				props: { defaultOpen: true, onValueChange: onValueChange, teams, getUserId, getUserName },
			});

			await user.click(screen.getByRole('option', { name: 'Bob' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('Bob');
		});

		it('resolves the label of an initially selected value', async () => {
			await render(GroupedApp, { props: { defaultValue: 3, teams, getUserId, getUserName } });

			expect(screen.getByTestId<HTMLInputElement>('input').value).toBe('Carol');
		});

		it('filters items by their derived labels and drops empty groups', async () => {
			const { user } = await render(GroupedApp, {
				props: { defaultOpen: true, teams, getUserId, getUserName },
			});

			await user.type(screen.getByTestId('input'), 'car');

			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(screen.getByRole('option', { name: 'Carol' })).not.toBe(null);
			expect(screen.queryByText('Engineering')).toBe(null);
			expect(screen.getByText('Design')).not.toBe(null);
		});

		it('passes leaf source items to a custom root filter', async () => {
			const filter = vi.fn((user: User) => user.id === 3);

			const { user } = await render(GroupedApp, {
				props: { defaultOpen: true, filter: filter, teams, getUserId, getUserName },
			});

			await user.type(screen.getByTestId('input'), 'x');

			expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
			expect(screen.getByRole('option', { name: 'Carol' })).not.toBe(null);
			expect(filter.mock.calls.every(([item]) => 'name' in item)).toBe(true);
			expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
		});

		it('applies the limit across groups and drops the emptied ones', async () => {
			await render(GroupedApp, {
				props: { defaultOpen: true, limit: 1, teams, getUserId, getUserName },
			});

			expect(screen.getAllByRole('option')).toHaveLength(1);
			expect(screen.getByText('Engineering')).not.toBe(null);
			expect(screen.queryByText('Design')).toBe(null);
		});

		it('projects externally filtered grouped source items into the derived value domain', async () => {
			const onValueChange = vi.fn();

			const { user } = await render(GroupedApp, {
				props: {
					defaultOpen: true,
					filteredItems: [{ value: 'Design', items: [users[2]] }],
					onValueChange: onValueChange,
					teams,
					getUserId,
					getUserName,
				},
			});

			expect(screen.getAllByRole('option')).toHaveLength(1);

			await user.click(screen.getByRole('option', { name: 'Carol' }));

			expect(onValueChange.mock.lastCall?.[0]).toBe(3);
		});

		it('resets an emptied external result when reopening a grouped selection', async () => {
			const { setProps, user } = await render(GroupedApp, {
				props: {
					defaultValue: 3,
					filteredItems: [{ value: 'Design', items: [users[2]] }],
					teams,
					getUserId,
					getUserName,
				},
			});

			expect(screen.getByTestId('input')).toHaveValue('Carol');

			await setProps({ filteredItems: [] });
			await user.click(screen.getByTestId('input'));

			expect(await screen.findAllByRole('option')).toHaveLength(3);
			expect(screen.getByRole('option', { name: 'Carol' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});

		it('resets an initially empty external result when opening a grouped selection', async () => {
			const { user } = await render(GroupedApp, {
				props: { defaultValue: 3, filteredItems: [], teams, getUserId, getUserName },
			});

			expect(screen.getByTestId('input')).toHaveValue('Carol');

			await user.click(screen.getByTestId('input'));

			expect(await screen.findAllByRole('option')).toHaveLength(3);
			expect(screen.getByRole('option', { name: 'Carol' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});

		it('only applies accessors to group items', async () => {
			const getValue = vi.fn((user: User) => user.id);
			const getLabel = vi.fn((user: User) => user.name);

			const App = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { teams, getValue, getLabel } = $props();
      		const items = $derived(Combobox.createItems(teams, {
      		getValue,
      		getLabel,
      		}));
      	</script>
      	<Combobox.Root items={items} defaultOpen>
      		<Combobox.Input />
      		<Combobox.List>
      			{#snippet item(group: any)}
      				<Combobox.Group items={group.items}>
      					<Combobox.Collection>
      						{#snippet children(user: any)}
      							<Combobox.Item value={user.id}>
      								{user.name}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.Collection>
      				</Combobox.Group>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { teams, getValue, getLabel } });

			// Filtering and resolving a selection force both accessors over the collection's leaves.
			await user.type(screen.getByRole('combobox'), 'a');
			await user.click(screen.getByRole('option', { name: 'Carol' }));

			expect(new Set(getValue.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
			expect(new Set(getLabel.mock.calls.map(([item]) => item.name))).toEqual(
				new Set(['Alice', 'Bob', 'Carol']),
			);
		});
	});
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped test above
// calls it.
function renderToString(_component: unknown, _options?: unknown): void {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
