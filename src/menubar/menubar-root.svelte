<!-- Ported from mui/base-ui packages/react/src/menubar/Menubar.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import * as MenubarDataAttributes from '../base/react/menubar/MenubarDataAttributes.js';
	import type { MenubarState } from './types.js';

	const menubarStateAttributesMapping: StateAttributesMapping<MenubarState> = {
		hasSubmenuOpen(value) {
			return value ? { [MenubarDataAttributes.hasSubmenuOpen]: '' } : null;
		},
	};
</script>

<script lang="ts">
	import FloatingTree from '../base/react/floating-ui-react/components/FloatingTree.component.svelte';
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { setMenubarContext } from '../base/react/menubar/MenubarContext.svelte.js';
	import MenubarContent from '../base/react/menubar/MenubarContent.svelte';
	import type { MenubarProps } from './types.js';

	/**
	 * The container for menus.
	 *
	 * Documentation: [Base UI Menubar](https://base-ui.com/react/components/menubar)
	 */
	let {
		orientation = 'horizontal',
		loopFocus = true,
		render,
		class: className,
		modal = true,
		disabled = false,
		id: idProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenubarProps = $props();

	let contentElement = $state.raw<HTMLElement | null>(null);
	let hasSubmenuOpen = $state(false);

	const uid = $props.id();
	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const menubarState: MenubarState = $derived({
		orientation,
		modal,
		hasSubmenuOpen,
	});

	const allowMouseUpTriggerRef = { current: false };

	function setContentElement(element: HTMLElement | null) {
		contentElement = element;
	}

	setMenubarContext({
		get contentElement() {
			return contentElement;
		},
		setContentElement,
		setHasSubmenuOpen(open: boolean) {
			hasSubmenuOpen = open;
		},
		get hasSubmenuOpen() {
			return hasSubmenuOpen;
		},
		get modal() {
			return modal;
		},
		get disabled() {
			return disabled;
		},
		get orientation() {
			return orientation;
		},
		allowMouseUpTriggerRef,
		get rootId() {
			return id;
		},
	});

	const defaultProps = $derived({ role: 'menubar', id, 'aria-orientation': orientation });
</script>

{#snippet content()}
	{@render children?.()}
{/snippet}

<FloatingTree>
	<MenubarContent>
		<CompositeRoot
			{render}
			class={className}
			{style}
			state={menubarState}
			stateAttributesMapping={menubarStateAttributesMapping}
			bind:ref
			refs={[setContentElement]}
			props={[defaultProps, elementProps]}
			{orientation}
			{loopFocus}
			enableHomeAndEndKeys
			highlightItemOnHover={hasSubmenuOpen}
			children={children ? content : undefined}
		/>
	</MenubarContent>
</FloatingTree>
