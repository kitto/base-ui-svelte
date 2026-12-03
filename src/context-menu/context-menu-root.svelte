<!-- Ported from mui/base-ui packages/react/src/context-menu/root/ContextMenuRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import { withBindableOpen } from '../internal/bindable-open.js';
	import MenuRootInternal from '../base/react/menu/root/MenuRootInternal.svelte';
	import { setMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import {
		setContextMenuRootContext,
		type ContextMenuRootContext,
	} from '../base/react/context-menu/root/ContextMenuRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import type { ContextMenuRootProps } from './types.js';

	/**
	 * A component that creates a context menu activated by right clicking or long pressing.
	 * Doesn't render its own HTML element.
	 *
	 * Documentation: [Base UI Context Menu](https://base-ui.com/react/components/context-menu)
	 */
	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: ContextMenuRootProps = $props();
	const rootProps = $derived(
		withBindableOpen<ContextMenuRootProps>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);

	let anchor = $state.raw<ContextMenuRootContext['anchor']>({
		getBoundingClientRect() {
			return DOMRect.fromRect({ width: 0, height: 0, x: 0, y: 0 });
		},
	});

	const backdropRef: ContextMenuRootContext['backdropRef'] = { current: null };
	const internalBackdropRef: ContextMenuRootContext['internalBackdropRef'] = { current: null };
	const actionsRef: ContextMenuRootContext['actionsRef'] = { current: null };
	const positionerRef: ContextMenuRootContext['positionerRef'] = { current: null };
	const allowMouseUpTriggerRef: ContextMenuRootContext['allowMouseUpTriggerRef'] = {
		current: true,
	};
	const initialCursorPointRef: ContextMenuRootContext['initialCursorPointRef'] = { current: null };
	const uid = $props.id();
	const id = useBaseUiId(undefined, uid);

	setContextMenuRootContext({
		get anchor() {
			return anchor;
		},
		setAnchor(next) {
			anchor = next;
		},
		actionsRef,
		backdropRef,
		internalBackdropRef,
		positionerRef,
		allowMouseUpTriggerRef,
		initialCursorPointRef,
		rootId: id,
	});
	// Context Menu is never a submenu of an enclosing Menu.
	setMenuRootContext(undefined);
</script>

<MenuRootInternal props={rootProps} />
