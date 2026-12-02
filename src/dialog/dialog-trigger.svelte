<!-- Ported from mui/base-ui packages/react/src/dialog/trigger/DialogTrigger.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { CLICK_TRIGGER_IDENTIFIER } from '../base/react/internals/constants.js';
	import { usePopupHandleStore } from '../base/react/utils/popups/usePopupHandleStore.svelte.js';
	import { useTriggerDataForwarding } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useOpenMethodTriggerProps } from '../base/react/utils/useOpenInteractionType.js';
	import type { DialogHandleStore } from '../base/react/dialog/store/DialogStore.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogTriggerProps, DialogTriggerState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled = false,
		nativeButton = true,
		id: idProp,
		payload,
		handle,
		children,
		...elementProps
	}: DialogTriggerProps<Payload> = $props();

	const uid = $props.id();
	const dialogRootStore = useDialogRootContext(true);
	const handleStore = usePopupHandleStore(() => handle);
	const store = $derived(
		(handleStore() ?? dialogRootStore) as DialogHandleStore<Payload> | undefined,
	);
	// svelte-ignore state_referenced_locally
	if (!store) {
		throw new Error(
			'Base UI: <Dialog.Trigger> must be used within <Dialog.Root> or provided with a handle.',
		);
	}
	const getStore = () => store!;

	const thisTriggerId = $derived(useBaseUiId(idProp, uid));
	const floatingContext = $derived(getStore().useState('floatingRootContext'));
	const isOpenedByThisTrigger = $derived(getStore().useState('isOpenedByTrigger', thisTriggerId));
	const popupId = $derived(getStore().useState('triggerPopupId', thisTriggerId));

	const triggerElementRef = { current: null as HTMLElement | null };

	const { registerTrigger, isMountedByThisTrigger } = useTriggerDataForwarding(
		() => thisTriggerId,
		triggerElementRef,
		getStore,
		() => ({ payload }),
	);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const click = useClick(() => floatingContext);
	const interactionTypeProps = useOpenMethodTriggerProps(
		() => getStore().select('open'),
		(interactionType) => {
			getStore().set('openMethod', interactionType);
		},
	);

	const state: DialogTriggerState = $derived({
		disabled,
		open: isOpenedByThisTrigger,
	});

	const rootTriggerProps = $derived(getStore().useState('triggerProps', isMountedByThisTrigger()));
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[buttonRef, registerTrigger, triggerElementRef]}
	stateAttributesMapping={triggerOpenStateMapping}
	props={mergeProps(
		click.reference,
		rootTriggerProps,
		interactionTypeProps,
		{
			[CLICK_TRIGGER_IDENTIFIER]: '',
			id: thisTriggerId,
			'aria-haspopup': 'dialog',
			'aria-expanded': isOpenedByThisTrigger,
			'aria-controls': popupId,
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
