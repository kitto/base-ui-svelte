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
	// reading effect itself created. A prop that `setProps` will change must be passed initially
	// (as `undefined` if need be).
	for (const key of keys) cell(key);

	const props = new Proxy({} as Props, {
		get(_, key) {
			return cell(key).value;
		},
		has(_, key) {
			return keys.has(key);
		},
		ownKeys() {
			return [...keys];
		},
		getOwnPropertyDescriptor(_, key) {
			return keys.has(key)
				? { enumerable: true, configurable: true, value: cell(key).value }
				: undefined;
		},
	});

	function update(next: Partial<Props>) {
		for (const key of Reflect.ownKeys(next)) {
			keys.add(key);
			cell(key).value = (next as Record<PropertyKey, unknown>)[key];
		}
	}

	return [props, update] as const;
}
