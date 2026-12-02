// Svelte port of packages/react/src/preview-card/root/PreviewCardContext.ts @ v1.9.0
// The context is the root's store.
import { getContext, setContext } from 'svelte';
import type { PreviewCardStore } from '../store/PreviewCardStore.js';

export type PreviewCardRootContext<Payload = unknown> = PreviewCardStore<Payload>;

const PreviewCardRootContextKey = Symbol('PreviewCardRootContext');

export function setPreviewCardRootContext(value: PreviewCardRootContext | undefined) {
	setContext(PreviewCardRootContextKey, value);
}

export function usePreviewCardRootContext(optional?: false): PreviewCardRootContext;
export function usePreviewCardRootContext(optional: true): PreviewCardRootContext | undefined;
export function usePreviewCardRootContext(optional?: boolean) {
	const context = getContext<PreviewCardRootContext | undefined>(PreviewCardRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: PreviewCardRootContext is missing. PreviewCard parts must be placed within <PreviewCard.Root>.',
		);
	}

	return context;
}
