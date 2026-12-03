// Ported from mui/base-ui packages/react/src/internals/labelable-provider/useAriaLabelledBy.ts @ v1.9.0
// Svelte: the inputs are getters and the result is a getter. Call during component init.
import { useBaseUiId } from '../useBaseUiId.js';

export function useAriaLabelledBy(
	params: () => {
		explicitAriaLabelledBy: string | undefined;
		labelId: string | undefined;
		enableFallback?: boolean;
		ariaLabel?: string | undefined;
	},
	labelSourceRef: { current: LabelSource | null },
	labelSourceId?: () => string | undefined,
	generatedId?: string,
): () => string | undefined {
	let fallbackAriaLabelledBy = $state<string | undefined>();

	const generatedLabelId = $derived(
		useBaseUiId(labelSourceId?.() ? `${labelSourceId()}-label` : undefined, generatedId),
	);
	const explicitAriaLabelledBy = $derived(params().explicitAriaLabelledBy);
	const labelId = $derived(params().labelId);
	const enableFallback = $derived(params().enableFallback ?? true);
	// A non-blank `aria-label` wins over any associated label, as it does on native inputs.
	const hasAriaLabel = $derived(Boolean(params().ariaLabel?.trim()));
	const implicitLabelId = $derived(hasAriaLabel ? undefined : labelId);
	const ariaLabelledBy = $derived(
		explicitAriaLabelledBy ?? implicitLabelId ?? fallbackAriaLabelledBy,
	);

	// Fallback for <span> controls labelled by wrapping/sibling native <label>.
	// Run after every commit so DOM association changes (e.g. label mount/unmount)
	// are reflected even when props/state deps are unchanged.
	// Svelte: there is no "every commit". The effect re-runs when its inputs change, and while the
	// fallback is in use a MutationObserver re-runs it when a label or the source's `id` changes,
	// which covers what React's per-commit run catches: a label that mounts elsewhere, or the
	// source's `id` attribute updating after this effect ran.
	let domVersion = $state(0);

	const fallbackEnabled = $derived(
		!(explicitAriaLabelledBy || labelId || hasAriaLabel || !enableFallback),
	);

	$effect(() => {
		void domVersion;
		const nextAriaLabelledBy = fallbackEnabled
			? getAriaLabelledBy(labelSourceRef.current, generatedLabelId)
			: undefined;

		if (fallbackAriaLabelledBy !== nextAriaLabelledBy) {
			fallbackAriaLabelledBy = nextAriaLabelledBy;
		}
	});

	$effect(() => {
		const source = labelSourceRef.current;
		if (!fallbackEnabled || !source || typeof MutationObserver === 'undefined') {
			return undefined;
		}

		return observeLabelChanges(source.getRootNode(), () => {
			domVersion += 1;
		});
	});

	return () => ariaLabelledBy;
}

// Svelte: one observer per document or shadow root, shared by every control that uses the
// fallback, and one notification per batch of mutations.
const rootObservers = new WeakMap<Node, { listeners: Set<() => void>; disconnect: () => void }>();

function observeLabelChanges(root: Node, listener: () => void): () => void {
	let entry = rootObservers.get(root);
	if (!entry) {
		const listeners = new Set<() => void>();
		const observer = new MutationObserver(() => {
			listeners.forEach((notify) => notify());
		});
		observer.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['id', 'for'],
		});
		entry = { listeners, disconnect: () => observer.disconnect() };
		rootObservers.set(root, entry);
	}

	const current = entry;
	current.listeners.add(listener);
	return () => {
		current.listeners.delete(listener);
		if (current.listeners.size === 0) {
			current.disconnect();
			rootObservers.delete(root);
		}
	};
}

function getAriaLabelledBy(labelSource?: LabelSource | null, generatedLabelId?: string) {
	const label = findAssociatedLabel(labelSource);
	if (!label) {
		return undefined;
	}

	if (!label.id && generatedLabelId) {
		label.id = generatedLabelId;
	}

	return label.id || undefined;
}

function findAssociatedLabel(labelSource?: LabelSource | null) {
	if (!labelSource) {
		return undefined;
	}

	// Fast path before the expensive `.labels` read.
	const parent = labelSource.parentElement;
	if (parent && parent.tagName === 'LABEL') {
		return parent as HTMLLabelElement;
	}

	const controlId = labelSource.id;
	if (controlId) {
		const nextSibling = labelSource.nextElementSibling as HTMLLabelElement | null;
		if (nextSibling && nextSibling.htmlFor === controlId) {
			return nextSibling;
		}
	}

	const labels = labelSource.labels;
	return labels && labels[0];
}

type LabelSource = HTMLElement & { labels?: NodeListOf<HTMLLabelElement> | null | undefined };
