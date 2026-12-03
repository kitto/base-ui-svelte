// Svelte port of packages/react/src/menu/filter-root/useVirtualFocusParentHandoff.ts @ v1.9.0
// Arguments are getters. Call during component init.
import { ownerDocument } from '../../../utils/owner.js';
import { activeElement, contains } from '../../../utils/shadowDom.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import type { MenuParent, MenuRoot } from '../root/MenuRoot.js';
import type { MenuStore } from '../store/MenuStore.js';
import { REASONS } from '../../internals/reasons.js';
import type { MenuFilterParentHandoff } from './MenuFilterContext.svelte.js';

/**
 * A plain submenu whose parent is filterable. The parent keeps real focus on its input, so its
 * trigger never blurs and its return focus waits for this popup's exit animation. The submenu
 * hands focus and the parent's highlight back itself.
 */
export function useVirtualFocusParentHandoff(
	store: MenuStore<unknown>,
	getParent: () => MenuParent,
	getOpen: () => boolean,
	getVirtualFocus: () => boolean,
): MenuFilterParentHandoff {
	const readParentStore = () => {
		const parent = getParent();
		return parent.type === 'menu' ? parent.store : null;
	};
	// Kept outside the reactive graph: focus events can still reach this popup while it is torn
	// down, after the deriveds behind `getParent` and `getVirtualFocus` are gone.
	let latestParentStore = readParentStore();
	let latestVirtualFocus = getVirtualFocus();
	useIsoLayoutEffect(
		() => {
			latestParentStore = readParentStore();
			latestVirtualFocus = getVirtualFocus();
		},
		() => [readParentStore(), getVirtualFocus()],
	);
	const parentStore = () => latestParentStore;

	function returnToParent(
		pStore: MenuStore<unknown> | null,
		virtualFocus: boolean,
		trigger: Element | null,
		reason: MenuRoot.ChangeEventReason | null,
	) {
		const focusOwner = pStore?.context.virtualFocusRef?.current;
		if (virtualFocus || store.select('open') || !pStore?.select('open') || !focusOwner) {
			return;
		}

		if (contains(store.context.popupRef.current, activeElement(ownerDocument(focusOwner)))) {
			focusOwner.focus({ preventScroll: true });
		}

		if (
			(reason === REASONS.listNavigation || reason === REASONS.escapeKey) &&
			pStore.state.activeIndex == null
		) {
			// The closing key is gone by this microtask, so there is no event to report it with.
			pStore.highlightItem(trigger, REASONS.none);
		}
	}

	useIsoLayoutEffect(
		() => {
			if (!getOpen()) {
				// Read the trigger now: an unmount can clear it before the microtask.
				const trigger = store.state.activeTriggerElement;
				const reason = store.select('lastOpenChangeReason');
				// Read now as well: the popup can be destroyed before the microtask runs.
				const pStore = parentStore();
				const virtualFocus = latestVirtualFocus;
				queueMicrotask(() => returnToParent(pStore, virtualFocus, trigger, reason));
			}
		},
		() => [getOpen()],
	);

	// Real focus entering this submenu is when a plain parent's trigger would blur: the parent has
	// no active item until a keyboard close hands the cursor back to the trigger.
	function handleFocus() {
		const pStore = parentStore();
		if (
			!latestVirtualFocus &&
			pStore?.context.virtualFocusRef &&
			pStore.state.activeIndex != null
		) {
			pStore.setActiveIndex(null, REASONS.none);
		}
	}

	return {
		get parentVirtualFocusRef() {
			return parentStore()?.context.virtualFocusRef;
		},
		handleFocus,
	};
}
