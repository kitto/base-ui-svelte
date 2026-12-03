// Props for a rendered test component, one reactive cell per key. Updating one prop leaves the
// others untouched, as React re-renders with a new props object whose other values keep their
// identity. Testing Library's own props object invalidates every prop on each `rerender`, which
// re-runs attachments and effects that read an unchanged prop.
export function createTestProps<Props extends Record<string, unknown>>(initial: Props) {
	const cells = new Map<PropertyKey, { value: unknown }>();

	function cell(key: PropertyKey) {
		let existing = cells.get(key);
		if (!existing) {
			let value = $state.raw((initial as Record<PropertyKey, unknown>)[key]);
			existing = {
				get value() {
					return value;
				},
				set value(next) {
					value = next;
				},
			};
			cells.set(key, existing);
		}
		return existing;
	}

	const keys = new Set<PropertyKey>(Reflect.ownKeys(initial));
	// Create the cells now, outside any effect: Svelte does not track a read of state that the
	// reading effect itself created. A key that `setProps` adds later gets its cell on first read;
	// `in` checks and key enumeration (rest props, spreads) track `keysVersion`, so they see it
	// appear. Pass a prop initially, or destructure it with a default, when a template reads it
	// directly before `setProps` adds it.
	for (const key of keys) cell(key);
	let keysVersion = $state(0);

	const props = new Proxy({} as Props, {
		get(_, key) {
			return cell(key).value;
		},
		has(_, key) {
			void keysVersion;
			return keys.has(key);
		},
		ownKeys() {
			void keysVersion;
			return [...keys];
		},
		getOwnPropertyDescriptor(_, key) {
			return keys.has(key)
				? { enumerable: true, configurable: true, value: cell(key).value }
				: undefined;
		},
	});

	function update(next: Partial<Props>) {
		let added = false;
		for (const key of Reflect.ownKeys(next)) {
			if (!keys.has(key)) {
				keys.add(key);
				added = true;
			}
			cell(key).value = (next as Record<PropertyKey, unknown>)[key];
		}
		if (added) keysVersion += 1;
	}

	return [props, update] as const;
}
