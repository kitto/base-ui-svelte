<!-- Ported from mui/base-ui packages/react/src/preview-card/trigger/PreviewCardTrigger.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import type { PreviewCardHandleStore } from '../base/react/preview-card/store/PreviewCardStore.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { usePopupHandleStore } from '../base/react/utils/popups/usePopupHandleStore.svelte.js';
	import { useTriggerDataForwarding } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { getInlineRectTriggerProps } from '../base/react/utils/popups/inlineRect.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { safePolygon } from '../base/react/floating-ui-react/safePolygon.js';
	import { useFocus } from '../base/react/floating-ui-react/hooks/useFocus.svelte.js';
	import { useHoverReferenceInteraction } from '../base/react/floating-ui-react/hooks/useHoverReferenceInteraction.svelte.js';
	import { CLOSE_DELAY, OPEN_DELAY } from '../base/react/preview-card/utils/constants.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PreviewCardTriggerProps, PreviewCardTriggerState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		delay,
		closeDelay,
		id: idProp,
		payload,
		handle,
		children,
		...elementProps
	}: PreviewCardTriggerProps<Payload> = $props();

	const uid = $props.id();
	const rootContext = usePreviewCardRootContext(true);
	const handleStore = usePopupHandleStore(() => handle);
	const store = $derived(
		(handleStore() ?? rootContext) as PreviewCardHandleStore<Payload> | undefined,
	);
	// svelte-ignore state_referenced_locally
	if (!store) {
		throw new Error(
			'Base UI: <PreviewCard.Trigger> must be either used within a <PreviewCard.Root> component or provided with a handle.',
		);
	}
	const getStore = () => store!;

	const thisTriggerId = $derived(useBaseUiId(idProp, uid));
	const isTriggerActive = $derived(getStore().useState('isTriggerActive', thisTriggerId));
	const isOpenedByThisTrigger = $derived(getStore().useState('isOpenedByTrigger', thisTriggerId));
	const floatingRootContext = $derived(getStore().useState('floatingRootContext'));
	const inlineRectCoordsRef = $derived(getStore().context.inlineRectCoordsRef);

	const triggerElementRef: { current: HTMLElement | null } = { current: null };

	const delayWithDefault = $derived(delay ?? OPEN_DELAY);
	const closeDelayWithDefault = $derived(closeDelay ?? CLOSE_DELAY);

	const { registerTrigger, isMountedByThisTrigger } = useTriggerDataForwarding(
		() => thisTriggerId,
		triggerElementRef,
		getStore,
		() => ({
			payload,
			closeDelay: closeDelayWithDefault,
		}),
	);

	const hoverProps = useHoverReferenceInteraction(
		() => floatingRootContext,
		() => ({
			mouseOnly: true,
			move: false,
			handleClose: safePolygon(),
			delay: () => ({ open: delayWithDefault, close: closeDelayWithDefault }),
			triggerElementRef,
			isActiveTrigger: isTriggerActive,
			isClosing: () => getStore().select('transitionStatus') === 'ending',
		}),
	);

	const focus = useFocus(
		() => floatingRootContext,
		() => ({ delay: delayWithDefault }),
	);

	const state: PreviewCardTriggerState = $derived({ open: isOpenedByThisTrigger });

	const rootTriggerProps = $derived(getStore().useState('triggerProps', isMountedByThisTrigger()));
	const inlineRectTriggerProps = $derived(
		getInlineRectTriggerProps(inlineRectCoordsRef, isOpenedByThisTrigger),
	);

	const refs = [registerTrigger, triggerElementRef];
</script>

<RenderElement
	tag="a"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	{refs}
	stateAttributesMapping={triggerOpenStateMapping}
	props={mergeProps(
		hoverProps() ?? EMPTY_OBJECT,
		focus.reference,
		rootTriggerProps,
		inlineRectTriggerProps,
		{ id: thisTriggerId },
		elementProps,
	)}
	{children}
/>
