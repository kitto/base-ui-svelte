// Ported from mui/base-ui packages/react/src/internals/resolveRenderedId.ts @ v1.9.0
// PORT: a `render` snippet is opaque, so `resolveRenderedId` counts only the part's own `id` prop.
// `useRenderedId`'s ref reads the id the element was rendered with instead, which covers an id a
// snippet sets, as Base UI reads it off the render element. It returns a fresh ref callback per
// call; call it inside a `$derived` so the ref changes when the registered id does, as Base UI's
// `useCallback` does.

interface ResolveRenderedIdProps {
	id?: string | undefined;
	render?: unknown;
}

/**
 * Resolves an element's id using the same precedence as `useRenderElement`.
 * Returns `''` when the element renders with an explicitly empty id, which consumers must treat
 * as "no id" rather than falling back to the generated one, so ARIA relationships never reference
 * an id no element carries.
 *
 * @internal
 */
export function resolveRenderedId(props: ResolveRenderedIdProps, fallbackId: string | undefined) {
	return props.id ?? fallbackId;
}

/**
 * Resolves the element's id and returns a ref that publishes it to the owner while mounted.
 * A generated fallback is never published as an override, so removing an explicit id lets the
 * element return to the generated one.
 *
 * @internal
 */
export function useRenderedId(
	props: ResolveRenderedIdProps,
	defaultId: string | undefined,
	setId: ((id: string | undefined) => void) | undefined,
) {
	const id = resolveRenderedId(props, defaultId);
	const registeredId = id === defaultId ? undefined : id;

	const ref = (element: HTMLElement | null) => {
		if (!element) {
			setId?.(undefined);
			return;
		}
		const renderedId = element.id;
		setId?.(renderedId === id ? registeredId : renderedId);
	};

	return [id, ref] as const;
}
