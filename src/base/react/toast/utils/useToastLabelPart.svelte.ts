// Ported from mui/base-ui packages/react/src/toast/utils/useToastLabelPart.ts @ v1.9.0
// Svelte: `useToastLabelPart` and `useToastLabelElement` are one call, since a part decides whether
// it renders before it renders rather than by inspecting a built element. Parameters come through
// a getter and the results are getters.
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { useBaseUiId } from '../../internals/useBaseUiId.js';
import { useToastRootContext } from '../root/ToastRootContext.svelte.js';
import { hasRenderableChildren } from './isRenderableNode.js';
import type { ToastNode } from '../useToastManager.svelte.js';

interface UseToastLabelPartParameters {
	idProp: string | undefined;
	children: ToastNode;
	render: unknown;
}

/**
 * Shared logic for `Toast.Title` and `Toast.Description`, which only differ by the rendered tag,
 * the fallback content, and which id setter they register with. Resolves the content, and
 * registers the id with the root while the part renders content.
 */
export function useToastLabelPart(
	getParameters: () => UseToastLabelPartParameters,
	part: 'title' | 'description',
	generatedId: string,
) {
	const root = useToastRootContext();

	const setId = part === 'title' ? root.setTitleId : root.setDescriptionId;
	const children = $derived.by((): ToastNode => {
		const childrenProp = getParameters().children;
		return childrenProp ?? (part === 'title' ? root.toast.title : root.toast.description);
	});

	const id = $derived(useBaseUiId(getParameters().idProp, generatedId));

	// Mounts the label element only when it carries renderable content (so a `render` snippet's
	// own children count, while a tag-name `render` stays conditional), registering the generated
	// id with the root while the part renders.
	const shouldRender = $derived(
		hasRenderableChildren({ render: getParameters().render, children }),
	);

	useIsoLayoutEffect(
		() => {
			if (!shouldRender) {
				return undefined;
			}

			const currentId = id;
			setId(currentId);
			return () => {
				setId((prevId) => (prevId === currentId ? undefined : prevId));
			};
		},
		() => [shouldRender, id, setId],
	);

	return {
		get id() {
			return id;
		},
		get children() {
			return children;
		},
		get type() {
			return root.toast.type;
		},
		get shouldRender() {
			return shouldRender;
		},
	};
}
