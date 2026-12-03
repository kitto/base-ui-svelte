// Ported from mui/base-ui packages/react/src/internals/labelable-provider/useLabel.ts @ v1.9.0
// Svelte: the parameters are a getter and the props come back through a getter, with DOM
// handler names (`onclick`, `onmousedown`, `onpointerdown`). Call during component init.
import { isHTMLElement, isShadowRoot } from '@floating-ui/utils/dom';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import { ownerDocument } from '../../../utils/owner.js';
import { closest, getTarget } from '../../floating-ui-react/utils.js';
import { useRegisteredLabelId } from '../../utils/useRegisteredLabelId.svelte.js';
import { DEFAULT_LABELABLE_CONTEXT, useLabelableContext } from './LabelableContext.js';

export function useLabel(
	params: () => UseLabelParameters = () => ({}),
	generatedId?: string,
): () => UseLabelReturnValue {
	const context = useLabelableContext();

	const syncLabelId: Dispatch<SetStateAction<string | undefined>> = (nextLabelId) => {
		context.setLabelId(nextLabelId);
		params().setLabelId?.(nextLabelId);
	};

	const id = useRegisteredLabelId(
		() => params().id,
		syncLabelId,
		generatedId,
		// Labels outside a provider share the default context, so each is its own target.
		context === DEFAULT_LABELABLE_CONTEXT ? syncLabelId : context,
	);

	const resolvedControlId = $derived(context.controlId ?? params().fallbackControlId);
	const native = $derived(params().native ?? false);

	function focusControl(event: MouseEvent) {
		const focusControlProp = params().focusControl;
		if (focusControlProp) {
			focusControlProp(event, resolvedControlId ?? undefined);
			return;
		}

		if (!resolvedControlId) {
			return;
		}

		const controlElement = getControlById(event.currentTarget as Element, resolvedControlId);
		if (isHTMLElement(controlElement)) {
			focusElementWithVisible(controlElement);
		}
	}

	function handleInteraction(event: MouseEvent) {
		const target = getTarget(event) as HTMLElement | null;
		if (closest(target, 'button,input,select,textarea')) {
			return;
		}

		// Prevent text selection when double clicking label.
		if (!event.defaultPrevented && event.detail > 1) {
			event.preventDefault();
		}

		if (native) {
			return;
		}

		focusControl(event);
	}

	const props = $derived(
		native
			? {
					id: id(),
					for: resolvedControlId,
					onmousedown: handleInteraction,
				}
			: {
					id: id(),
					onclick: handleInteraction,
					onpointerdown(event: PointerEvent) {
						event.preventDefault();
					},
				},
	);

	return () => props;
}

export interface UseLabelParameters {
	id?: string | undefined;
	/**
	 * Control id used when no labelable context control id exists.
	 */
	fallbackControlId?: string | undefined;
	/**
	 * Whether the rendered element is a native `<label>`.
	 * @default false
	 */
	native?: boolean | undefined;
	/**
	 * Additional callback to sync the current label id with local component state/store.
	 */
	setLabelId?: Dispatch<SetStateAction<string | undefined>> | undefined;
	/**
	 * Custom focus handler for non-native labels.
	 * If omitted, focus behavior targets the resolved control id.
	 */
	focusControl?: ((event: MouseEvent, controlId: string | undefined) => void) | undefined;
}

export type UseLabelReturnValue = Record<string, unknown>;

export function getControlById(label: Element, id: string) {
	let root = label.getRootNode();
	while (isShadowRoot(root)) {
		const element = root.getElementById(id);
		if (element) {
			return element;
		}
		root = root.host.getRootNode();
	}
	return ownerDocument(label).getElementById(id);
}

export function focusElementWithVisible(element: HTMLElement) {
	element.focus({
		// Available from Chrome 144+ (January 2026).
		// Safari and Firefox already support it.
		focusVisible: true,
	});
}
