<!-- Ported from mui/base-ui packages/react/src/popover/trigger/PopoverTrigger.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { safePolygon } from '../base/react/floating-ui-react/safePolygon.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useHoverReferenceInteraction } from '../base/react/floating-ui-react/hooks/useHoverReferenceInteraction.svelte.js';
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import type { PopoverStore } from '../base/react/popover/store/PopoverStore.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import {
		triggerOpenStateMapping,
		pressableTriggerOpenStateMapping,
	} from '../base/react/utils/popupStateMapping.js';
	import { CLICK_TRIGGER_IDENTIFIER } from '../base/react/internals/constants.js';
	import { OPEN_DELAY } from '../base/react/popover/utils/constants.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import FocusGuard from '../base/react/utils/FocusGuard.svelte';
	import { usePopupHandleStore } from '../base/react/utils/popups/usePopupHandleStore.svelte.js';
	import { useTriggerDataForwarding } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useTriggerFocusGuards } from '../base/react/utils/popups/useTriggerFocusGuards.js';
	import { useOpenMethodTriggerProps } from '../base/react/utils/useOpenInteractionType.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverTriggerProps, PopoverTriggerState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled = false,
		nativeButton = true,
		handle,
		payload,
		openOnHover = false,
		delay = OPEN_DELAY,
		closeDelay = 0,
		id: idProp,
		children,
		...elementProps
	}: PopoverTriggerProps<Payload> = $props();

	const uid = $props.id();
	const rootStore = usePopoverRootContext(true);
	const handleStore = usePopupHandleStore(() => handle);
	const store = $derived((handleStore() ?? rootStore) as PopoverStore<Payload> | undefined);
	// svelte-ignore state_referenced_locally
	if (!store) {
		throw new Error(
			'Base UI: <Popover.Trigger> must be either used within a <Popover.Root> component or provided with a handle.',
		);
	}
	const getStore = () => store!;

	const thisTriggerId = $derived(useBaseUiId(idProp, uid));
	const isTriggerActive = $derived(getStore().useState('isTriggerActive', thisTriggerId));
	const floatingContext = $derived(getStore().useState('floatingRootContext'));
	const isOpenedByThisTrigger = $derived(getStore().useState('isOpenedByTrigger', thisTriggerId));
	const popupId = $derived(getStore().useState('triggerPopupId', thisTriggerId));

	const triggerElementRef: { current: HTMLElement | null } = { current: null };

	const { registerTrigger, isMountedByThisTrigger } = useTriggerDataForwarding(
		() => thisTriggerId,
		triggerElementRef,
		getStore,
		() => ({
			payload,
			disabled,
			openOnHover,
			closeDelay,
		}),
	);

	const isPressOpenedByThisTrigger = $derived(
		getStore().useState('isPressOpenedByTrigger', thisTriggerId),
	);
	const isTouchPressOpen = $derived(getStore().useState('isTouchPressOpen', openOnHover));
	const hasFocusGuards = $derived(getStore().useState('hasTriggerFocusGuards', thisTriggerId));

	const hoverProps = useHoverReferenceInteraction(
		() => floatingContext,
		() => ({
			enabled: !disabled && openOnHover && !isTouchPressOpen,
			mouseOnly: true,
			move: false,
			handleClose: safePolygon(),
			restMs: delay,
			delay: {
				close: closeDelay,
			},
			triggerElementRef,
			isActiveTrigger: isTriggerActive,
			isClosing: () => getStore().select('transitionStatus') === 'ending',
		}),
	);

	const click = useClick(
		() => floatingContext,
		() => ({ stickIfOpen: () => getStore().context.stickIfOpen }),
	);
	const interactionTypeProps = useOpenMethodTriggerProps(
		() => getStore().select('open'),
		(interactionType) => {
			getStore().set('openMethod', interactionType);
		},
	);

	const rootTriggerProps = $derived(getStore().useState('triggerProps', isMountedByThisTrigger()));

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const stateAttributesMapping = $derived({
		open(value: boolean) {
			if (isPressOpenedByThisTrigger) {
				return pressableTriggerOpenStateMapping.open(value);
			}

			return triggerOpenStateMapping.open(value);
		},
	});

	const { handlePreFocusGuardFocus, handleFocusTargetFocus } = useTriggerFocusGuards(
		getStore,
		triggerElementRef,
	);

	const state: PopoverTriggerState = $derived({
		disabled,
		open: isOpenedByThisTrigger,
	});
</script>

{#if hasFocusGuards}
	<FocusGuard
		refs={[getStore().context.beforeTriggerFocusGuardRef]}
		onfocus={handlePreFocusGuardFocus}
	/>
{/if}
<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[buttonRef, registerTrigger, triggerElementRef]}
	{stateAttributesMapping}
	props={mergeProps(
		click.reference,
		hoverProps() ?? EMPTY_OBJECT,
		rootTriggerProps,
		interactionTypeProps,
		{
			[CLICK_TRIGGER_IDENTIFIER as string]: '',
			id: thisTriggerId,
			'aria-haspopup': 'dialog' as const,
			'aria-expanded': isOpenedByThisTrigger,
			'aria-controls': popupId,
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
{#if hasFocusGuards}
	<FocusGuard refs={[getStore().context.triggerFocusTargetRef]} onfocus={handleFocusTargetFocus} />
{/if}
