<!-- Ported from mui/base-ui packages/react/src/drawer/root/DrawerRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import DialogRootImpl from '../base/react/dialog/root/DialogRootImpl.svelte';
	import DrawerProviderReporter from '../base/react/drawer/root/DrawerProviderReporter.svelte';
	import {
		setDrawerRootContext,
		useDrawerRootContext,
	} from '../base/react/drawer/root/DrawerRootContext.svelte.js';
	import type {
		DrawerNestedSwipeProgressStore,
		DrawerRootContext,
		DrawerSnapPoint,
	} from '../base/react/drawer/root/DrawerRootContext.svelte.js';
	import type {
		DrawerRootChangeEventDetails,
		DrawerRootSnapPointChangeEventDetails,
	} from '../base/react/drawer/root/DrawerRoot.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import type { DialogRootProps } from '../dialog/types.js';
	import type { DrawerRootProps } from './types.js';

	let props: DrawerRootProps<Payload> = $props();

	const swipeDirection = $derived(props.swipeDirection ?? 'down');
	const snapToSequentialPoints = $derived(props.snapToSequentialPoints ?? false);

	const parentDrawerRootContext = useDrawerRootContext(true);

	const notifyParentSwipeProgressChange = parentDrawerRootContext?.onNestedSwipeProgressChange;
	const notifyParentFrontmostHeight = parentDrawerRootContext?.onNestedFrontmostHeightChange;
	const notifyParentSwipingChange = parentDrawerRootContext?.onNestedSwipingChange;
	const notifyParentHasNestedDrawer = parentDrawerRootContext?.onNestedDrawerPresenceChange;

	let popupHeight = $state.raw(0);
	let frontmostHeight = $state.raw(0);
	let hasNestedDrawer = $state.raw(false);
	let nestedSwiping = $state.raw(false);
	const nestedSwipeProgressStore = createNestedSwipeProgressStore();

	const resolvedDefaultSnapPoint = $derived(
		props.defaultSnapPoint !== undefined ? props.defaultSnapPoint : (props.snapPoints?.[0] ?? null),
	);
	const isSnapPointControlled = $derived(props.snapPoint !== undefined);

	const activeSnapPointState = useControlled<DrawerSnapPoint | null>({
		controlled: () => props.snapPoint,
		default: () => resolvedDefaultSnapPoint,
		name: 'Drawer',
		state: 'snapPoint',
	});

	let isNestedDrawerOpen = false;
	const swipeAreaActiveRef = { current: false };

	function setActiveSnapPoint(
		nextSnapPoint: DrawerSnapPoint | null,
		eventDetails?: DrawerRootSnapPointChangeEventDetails,
	) {
		const resolvedEventDetails = eventDetails ?? createChangeEventDetails(REASONS.none);

		props.onSnapPointChange?.(nextSnapPoint, resolvedEventDetails);

		if (resolvedEventDetails.isCanceled) {
			return;
		}

		activeSnapPointState.setValue(nextSnapPoint);
	}

	const resolvedActiveSnapPoint = $derived.by(() => {
		const activeSnapPoint = activeSnapPointState.value;
		const snapPoints = props.snapPoints;
		if (isSnapPointControlled) {
			return activeSnapPoint;
		}

		if (!snapPoints || snapPoints.length === 0) {
			return activeSnapPoint;
		}

		if (
			activeSnapPoint === null ||
			!snapPoints.some((snapPoint) => Object.is(snapPoint, activeSnapPoint))
		) {
			return resolvedDefaultSnapPoint;
		}

		return activeSnapPoint;
	});

	function onPopupHeightChange(height: number) {
		popupHeight = height;

		if (!isNestedDrawerOpen && height > 0) {
			frontmostHeight = height;
		}
	}

	function onNestedFrontmostHeightChange(height: number) {
		if (height > 0) {
			isNestedDrawerOpen = true;
			frontmostHeight = height;
			return;
		}

		isNestedDrawerOpen = false;
		if (untrack(() => popupHeight) > 0) {
			frontmostHeight = untrack(() => popupHeight);
		}
	}

	function onNestedDrawerPresenceChange(present: boolean) {
		hasNestedDrawer = present;
	}

	function onNestedSwipeProgressChange(progress: number) {
		nestedSwipeProgressStore.set(progress);
		notifyParentSwipeProgressChange?.(progress);
	}

	function onNestedSwipingChange(swiping: boolean) {
		nestedSwiping = swiping;
		notifyParentSwipingChange?.(swiping);
	}

	function handleOpenChange(nextOpen: boolean, eventDetails: DrawerRootChangeEventDetails) {
		props.onOpenChange?.(nextOpen, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		const snapPoints = props.snapPoints;
		if (!nextOpen && snapPoints && snapPoints.length > 0) {
			setActiveSnapPoint(
				untrack(() => resolvedDefaultSnapPoint),
				createChangeEventDetails(
					eventDetails.reason,
					eventDetails.event,
					eventDetails.trigger as HTMLElement | undefined,
				),
			);
		}
	}

	const contextValue: DrawerRootContext = {
		get swipeDirection() {
			return swipeDirection;
		},
		swipeAreaActiveRef,
		get snapToSequentialPoints() {
			return snapToSequentialPoints;
		},
		get snapPoints() {
			return props.snapPoints;
		},
		get activeSnapPoint() {
			return resolvedActiveSnapPoint;
		},
		setActiveSnapPoint,
		get frontmostHeight() {
			return frontmostHeight;
		},
		get popupHeight() {
			return popupHeight;
		},
		get hasNestedDrawer() {
			return hasNestedDrawer;
		},
		get nestedSwiping() {
			return nestedSwiping;
		},
		nestedSwipeProgressStore,
		onNestedDrawerPresenceChange,
		onPopupHeightChange,
		onNestedFrontmostHeightChange,
		onNestedSwipingChange,
		onNestedSwipeProgressChange,
		notifyParentFrontmostHeight,
		notifyParentSwipingChange,
		notifyParentSwipeProgressChange,
		notifyParentHasNestedDrawer,
	};

	setDrawerRootContext(contextValue);

	// Base UI renders a `DrawerProviderReporter` ahead of the children, inside the dialog root.
	const dialogProps: DialogRootProps<Payload> = {
		get open() {
			return props.open;
		},
		get defaultOpen() {
			return props.defaultOpen ?? false;
		},
		onOpenChange: handleOpenChange as DialogRootProps<Payload>['onOpenChange'],
		get onOpenChangeComplete() {
			return props.onOpenChangeComplete;
		},
		get disablePointerDismissal() {
			return props.disablePointerDismissal ?? false;
		},
		get modal() {
			return props.modal ?? true;
		},
		get actionsRef() {
			return props.actionsRef;
		},
		get handle() {
			return props.handle;
		},
		get triggerId() {
			return props.triggerId;
		},
		get defaultTriggerId() {
			return props.defaultTriggerId ?? null;
		},
		get children() {
			return resolvedChildren;
		},
	};

	function createNestedSwipeProgressStore(): DrawerNestedSwipeProgressStore & {
		set: (progress: number) => void;
	} {
		let progress = 0;
		const listeners = new Set<() => void>();

		return {
			getSnapshot: () => progress,
			set(nextProgress) {
				const resolved = Number.isFinite(nextProgress) ? nextProgress : 0;
				if (resolved === progress) {
					return;
				}

				progress = resolved;
				listeners.forEach((listener) => {
					listener();
				});
			},
			subscribe(listener) {
				listeners.add(listener);
				return () => {
					listeners.delete(listener);
				};
			},
		};
	}
</script>

{#snippet resolvedChildren(args: { payload: Payload | undefined })}
	<DrawerProviderReporter />
	{@render props.children?.(args)}
{/snippet}

<DialogRootImpl mode="drawer" props={dialogProps} />
