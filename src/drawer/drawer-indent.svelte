<!-- Ported from mui/base-ui packages/react/src/drawer/indent/DrawerIndent.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import type { DrawerIndentState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<DrawerIndentState> = {
		active(value): Record<string, string> | null {
			if (value) {
				return { 'data-active': '' };
			}
			return { 'data-inactive': '' };
		},
	};
</script>

<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useDrawerProviderContext } from '../base/react/drawer/provider/DrawerProviderContext.svelte.js';
	import * as DrawerBackdropCssVars from '../base/react/drawer/backdrop/DrawerBackdropCssVars.js';
	import * as DrawerPopupCssVars from '../base/react/drawer/popup/DrawerPopupCssVars.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DrawerIndentProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: DrawerIndentProps = $props();

	const providerContext = useDrawerProviderContext();

	const active = $derived(providerContext?.active ?? false);
	const visualStateStore = providerContext?.visualStateStore;

	const indentRef: { current: HTMLElement | null } = { current: null };

	useIsoLayoutEffect(
		() => {
			const element = indentRef.current;
			if (!element || !visualStateStore) {
				return undefined;
			}

			const syncVisualState = () => {
				const { swipeProgress, frontmostHeight } = visualStateStore.getSnapshot();
				if (swipeProgress <= 0) {
					element.style.setProperty(DrawerBackdropCssVars.swipeProgress, '0');
				} else {
					element.style.setProperty(DrawerBackdropCssVars.swipeProgress, `${swipeProgress}`);
				}

				if (frontmostHeight <= 0) {
					element.style.removeProperty(DrawerPopupCssVars.height);
				} else {
					element.style.setProperty(DrawerPopupCssVars.height, `${frontmostHeight}px`);
				}
			};

			syncVisualState();

			const unsubscribe = visualStateStore.subscribe(syncVisualState);
			return () => {
				unsubscribe();
				element.style.setProperty(DrawerBackdropCssVars.swipeProgress, '0');
				element.style.removeProperty(DrawerPopupCssVars.height);
			};
		},
		() => [visualStateStore],
	);

	const partState: DrawerIndentState = $derived({
		active,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[indentRef]}
	{stateAttributesMapping}
	props={mergeProps(
		{
			style: {
				[DrawerBackdropCssVars.swipeProgress]: '0',
			},
		},
		elementProps,
	)}
	{children}
/>
