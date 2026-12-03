<!-- Ported from mui/base-ui packages/react/src/drawer/root/DrawerRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { withBindableOpen } from '../internal/bindable-open.js';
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

	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: DrawerRootProps<Payload> = $props();
	const rootProps = $derived(
		withBindableOpen<DrawerRootProps<Payload>>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);

	const swipeDirection = $derived(rootProps.swipeDirection ?? 'down');
	const snapToSequentialPoints = $derived(rootProps.snapToSequentialPoints ?? false);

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
		rootProps.defaultSnapPoint !== undefined
			? rootProps.defaultSnapPoint
			: (rootProps.snapPoints?.[0] ?? null),
	);
	const isSnapPointControlled = $derived(rootProps.snapPoint !== undefined);

	const activeSnapPointState = useControlled<DrawerSnapPoint | null>({
		controlled: () => rootProps.snapPoint,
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

		rootProps.onSnapPointChange?.(nextSnapPoint, resolvedEventDetails);

		if (resolvedEventDetails.isCanceled) {
			return;
		}

		activeSnapPointState.setValue(nextSnapPoint);
	}

	const resolvedActiveSnapPoint = $derived.by(() => {
		const activeSnapPoint = activeSnapPointState.value;
		const snapPoints = rootProps.snapPoints;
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
		rootProps.onOpenChange?.(nextOpen, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		const snapPoints = rootProps.snapPoints;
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
			return rootProps.snapPoints;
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
			return rootProps.open;
		},
		get defaultOpen() {
			return rootProps.defaultOpen ?? false;
		},
		onOpenChange: handleOpenChange as DialogRootProps<Payload>['onOpenChange'],
		get onOpenChangeComplete() {
			return rootProps.onOpenChangeComplete;
		},
		get disablePointerDismissal() {
			return rootProps.disablePointerDismissal ?? false;
		},
		get modal() {
			return rootProps.modal ?? true;
		},
		get actionsRef() {
			return rootProps.actionsRef;
		},
		get handle() {
			return rootProps.handle;
		},
		get triggerId() {
			return rootProps.triggerId;
		},
		get defaultTriggerId() {
			return rootProps.defaultTriggerId ?? null;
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
	{@render rootProps.children?.(args)}
{/snippet}

<DialogRootImpl mode="drawer" props={dialogProps} />
