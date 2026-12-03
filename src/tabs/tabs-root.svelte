<!-- Ported from mui/base-ui packages/react/src/tabs/root/TabsRoot.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { CompositeMetadata } from '../base/react/internals/composite/list/CompositeList.svelte';
	import type { TabsTabActivationDirection, TabsTabMetadata, TabsTabValue } from './types.js';

	type TabMap = Map<Node, CompositeMetadata<TabsTabMetadata>>;

	function findTabElement(tabMap: TabMap, value: TabsTabValue): HTMLElement | null {
		for (const [tabElement, tabMetadata] of tabMap.entries()) {
			if (value === tabMetadata.value) {
				return tabElement as HTMLElement;
			}
		}

		return null;
	}

	function computeActivationDirection(
		oldValue: TabsTabValue | null,
		newValue: TabsTabValue | null,
		orientation: 'horizontal' | 'vertical',
		tabMap: TabMap,
	): TabsTabActivationDirection {
		if (oldValue == null || newValue == null) {
			return 'none';
		}

		const [positionProp, backward, forward] =
			orientation === 'horizontal'
				? (['left', 'left', 'right'] as const)
				: (['top', 'up', 'down'] as const);

		const oldTab = findTabElement(tabMap, oldValue);
		const newTab = findTabElement(tabMap, newValue);

		if (oldTab == null || newTab == null) {
			// Fallback for dynamic tabs: when a tab element isn't registered yet
			// (e.g. added and selected in the same update), infer direction from
			// the values themselves. Works for comparable types (numbers, strings).
			if (
				oldTab !== newTab &&
				(typeof oldValue === 'number' || typeof oldValue === 'string') &&
				typeof oldValue === typeof newValue
			) {
				return newValue > oldValue ? forward : backward;
			}
			return 'none';
		}

		const oldPosition = oldTab.getBoundingClientRect()[positionProp];
		const newPosition = newTab.getBoundingClientRect()[positionProp];

		if (newPosition < oldPosition) {
			return backward;
		}
		if (newPosition > oldPosition) {
			return forward;
		}

		return 'none';
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import { setTabsRootContext } from '../base/react/tabs/root/TabsRootContext.js';
	import { tabsStateAttributesMapping } from '../base/react/tabs/root/stateAttributesMapping.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		TabsRootChangeEventDetails,
		TabsRootChangeEventReason,
		TabsRootProps,
		TabsRootState,
	} from './types.js';

	/**
	 * Groups the tabs and the corresponding panels.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Tabs](https://base-ui.com/react/components/tabs)
	 */
	let {
		class: className,
		defaultValue: defaultValueProp,
		onValueChange: onValueChangeProp,
		orientation = 'horizontal',
		render,
		value: valueProp = $bindable(),
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TabsRootProps = $props();

	// Track whether the user explicitly provided a defined `defaultValue` prop.
	// Used to determine if we should honor a disabled tab selection.
	const hasExplicitDefaultValueProp = untrack(() => defaultValueProp) !== undefined;

	const tabPanelRefs: { current: Array<HTMLElement | null> } = { current: [] };
	// The latest map, outside reactivity. Registration cleanups run as effect teardowns, where
	// Svelte reads state as it was before the update (PORTING.md); this stands in for React's
	// `setMountedTabPanels((prev) => ...)` updater, which always sees the latest map.
	const latestMountedTabPanels = { current: new Map<TabsTabValue, string>() };
	let mountedTabPanels = $state.raw(latestMountedTabPanels.current);

	function setMountedTabPanels(next: Map<TabsTabValue, string>) {
		latestMountedTabPanels.current = next;
		mountedTabPanels = next;
	}

	const valueState = useControlled<TabsTabValue>({
		controlled: () => valueProp,
		default: () => (defaultValueProp === undefined ? 0 : defaultValueProp),
		name: 'Tabs',
		state: 'value',
	});
	const value = $derived(valueState.value);

	const isControlled = untrack(() => valueProp) !== undefined;

	let tabMap: TabMap = $state.raw(new Map());
	const lastKnownTabElementRef: { current: Node | undefined } = { current: undefined };

	function setTabMap(map: TabMap) {
		tabMap = map;
	}

	// Used for activation direction detection via tab element positions.
	function getTabElementBySelectedValue(selectedValue: TabsTabValue): HTMLElement | null {
		return findTabElement(tabMap, selectedValue);
	}

	let activationDirectionState = $state.raw({
		previousValue: untrack(() => value),
		tabActivationDirection: 'none' as TabsTabActivationDirection,
	});

	// Compute activation direction during render when value changes so children see
	// the correct direction on their very first render after the selection update.
	// The previous value snapshot is stored in state and synced after commit.
	// https://github.com/mui/base-ui/issues/3873
	const activation = $derived.by(() => {
		const { previousValue, tabActivationDirection: committedTabActivationDirection } =
			activationDirectionState;

		let tabActivationDirection = committedTabActivationDirection;
		let directionComputationIncomplete = false;

		if (previousValue !== value) {
			tabActivationDirection = computeActivationDirection(
				previousValue,
				value,
				orientation,
				tabMap,
			);

			// When a new tab is added and selected in the same controlled update,
			// the tab element may not yet be registered in tabMap, so direction was
			// computed from a value-based fallback. Keep the previous value snapshot
			// stale so we re-compute from DOM positions once tabMap is up to date.
			directionComputationIncomplete =
				previousValue != null && value != null && findTabElement(tabMap, value) == null;
		}

		const nextPreviousValue = directionComputationIncomplete ? previousValue : value;
		const shouldSyncActivationDirectionState =
			previousValue !== nextPreviousValue ||
			committedTabActivationDirection !== tabActivationDirection;

		return { tabActivationDirection, nextPreviousValue, shouldSyncActivationDirectionState };
	});
	const tabActivationDirection = $derived(activation.tabActivationDirection);

	useIsoLayoutEffect(
		() => {
			if (!activation.shouldSyncActivationDirectionState) {
				return;
			}

			activationDirectionState = {
				previousValue: activation.nextPreviousValue,
				tabActivationDirection: activation.tabActivationDirection,
			};
		},
		() => [
			activation.nextPreviousValue,
			activation.shouldSyncActivationDirectionState,
			activation.tabActivationDirection,
		],
	);

	function onValueChange(newValue: TabsTabValue, eventDetails: TabsRootChangeEventDetails) {
		const activationDirection = computeActivationDirection(value, newValue, orientation, tabMap);

		eventDetails.activationDirection = activationDirection;

		onValueChangeProp?.(newValue, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		// Tab values can be functions, which would otherwise be called as state updaters.
		valueState.setValue(() => newValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled root writes the new value
		// back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = newValue;
		}
	}

	function notifyAutomaticValueChange(nextValue: TabsTabValue, reason: TabsRootChangeEventReason) {
		onValueChangeProp?.(
			nextValue,
			createChangeEventDetails(reason, undefined, undefined, {
				activationDirection: 'none' as TabsTabActivationDirection,
			}),
		);
	}

	function registerMountedTabPanel(panelValue: TabsTabValue, panelId: string) {
		const next = new Map(latestMountedTabPanels.current);
		next.set(panelValue, panelId);
		setMountedTabPanels(next);

		return () => {
			const previous = latestMountedTabPanels.current;
			// Another panel with the same value took ownership in the meantime;
			// leave its registration in place.
			if (previous.get(panelValue) !== panelId) {
				return;
			}

			const afterRemoval = new Map(previous);
			afterRemoval.delete(panelValue);
			setMountedTabPanels(afterRemoval);
		};
	}

	// get the `id` attribute of <Tabs.Panel> to set as the value of `aria-controls` on <Tabs.Tab>
	function getTabPanelIdByValue(tabValue: TabsTabValue) {
		return mountedTabPanels.get(tabValue);
	}

	// get the `id` attribute of <Tabs.Tab> to set as the value of `aria-labelledby` on <Tabs.Panel>
	function getTabIdByPanelValue(tabPanelValue: TabsTabValue) {
		for (const tabMetadata of tabMap.values()) {
			if (tabPanelValue === tabMetadata.value) {
				return tabMetadata.id;
			}
		}
		return undefined;
	}

	setTabsRootContext({
		getTabElementBySelectedValue,
		getTabIdByPanelValue,
		getTabPanelIdByValue,
		onValueChange,
		get orientation() {
			return orientation;
		},
		registerMountedTabPanel,
		setTabMap,
		get tabActivationDirection() {
			return tabActivationDirection;
		},
		get value() {
			return value;
		},
	});

	const selectedTabMetadata = $derived.by(() => {
		for (const tabMetadata of tabMap.values()) {
			if (tabMetadata.value === value) {
				return tabMetadata;
			}
		}
		return undefined;
	});

	// Find the first non-disabled tab value.
	// Used as a fallback when the current selection is disabled or missing.
	const firstEnabledTabValue = $derived.by(() => {
		for (const tabMetadata of tabMap.values()) {
			if (!tabMetadata.disabled) {
				return tabMetadata.value;
			}
		}
		return undefined;
	});

	// Implicit uncontrolled selections are still automatic changes, so notify
	// once when the tabs first register. Explicit defaults are treated as user-owned.
	const shouldNotifyInitialValueChangeRef = { current: !hasExplicitDefaultValueProp };
	// useControlled warns if defaultValue changes after mount, but the
	// disabled-default honor policy below still needs a stable initial value.
	const initialDefaultValueRef = {
		current: untrack(() => (defaultValueProp === undefined ? 0 : defaultValueProp)),
	};
	// An explicit defaultValue can intentionally point at a disabled tab on mount.
	// Once that selection becomes valid, later disabled states should fall back.
	const shouldHonorDisabledDefaultValueRef = { current: hasExplicitDefaultValueProp };
	const didRegisterTabsRef = { current: false };

	// Uncontrolled roots own automatic fallback. Controlled roots keep the exact
	// value supplied by the parent, even when that tab is disabled or missing.
	useIsoLayoutEffect(
		() => {
			if (isControlled) {
				return;
			}

			function commitAutomaticValueChange(
				fallbackValue: TabsTabValue,
				fallbackReason: TabsRootChangeEventReason,
			) {
				valueState.setValue(() => fallbackValue);
				// Automatic fallbacks are not directional transitions; reset the direction
				// alongside the value so the batched commit keeps both in sync.
				activationDirectionState = {
					previousValue: fallbackValue,
					tabActivationDirection: 'none',
				};
				notifyAutomaticValueChange(fallbackValue, fallbackReason);
				// Mark the initial notification as delivered only after the consumer
				// callback returns. The fallback value is queued first so automatic
				// consistency updates are not cancelable through a throwing handler.
				shouldNotifyInitialValueChangeRef.current = false;
			}

			if (tabMap.size === 0) {
				// A Suspense boundary outside the root can clean up layout effects while
				// keeping the previous tabs connected. Don't treat that as removal.
				if (
					didRegisterTabsRef.current &&
					value !== null &&
					!lastKnownTabElementRef.current?.isConnected
				) {
					commitAutomaticValueChange(null, REASONS.missing);
				}
				return;
			}

			didRegisterTabsRef.current = true;
			lastKnownTabElementRef.current = tabMap.keys().next().value;

			const selectionIsDisabled = selectedTabMetadata?.disabled;
			const selectionIsMissing = selectedTabMetadata == null && value !== null;

			if (!selectionIsDisabled && value === initialDefaultValueRef.current) {
				shouldHonorDisabledDefaultValueRef.current = false;
			}

			if (
				shouldHonorDisabledDefaultValueRef.current &&
				selectionIsDisabled &&
				value === initialDefaultValueRef.current
			) {
				return;
			}

			const shouldNotifyInitialValueChange = shouldNotifyInitialValueChangeRef.current;

			if (selectionIsDisabled || selectionIsMissing) {
				const fallbackValue = firstEnabledTabValue ?? null;

				if (value === fallbackValue) {
					// Already at the fallback value; no commit or notification needed,
					// but record that the implicit-initial transition has resolved.
					shouldNotifyInitialValueChangeRef.current = false;
					return;
				}

				let fallbackReason: TabsRootChangeEventReason = REASONS.missing;

				if (shouldNotifyInitialValueChange) {
					fallbackReason = REASONS.initial;
				} else if (selectionIsDisabled) {
					fallbackReason = REASONS.disabled;
				}

				commitAutomaticValueChange(fallbackValue, fallbackReason);
				return;
			}

			if (shouldNotifyInitialValueChange && selectedTabMetadata != null) {
				notifyAutomaticValueChange(value, REASONS.initial);
				shouldNotifyInitialValueChangeRef.current = false;
			}
		},
		() => [firstEnabledTabValue, isControlled, selectedTabMetadata, tabMap, value],
	);

	const rootState: TabsRootState = $derived({
		orientation,
		tabActivationDirection,
	});
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

<CompositeList elementsRef={tabPanelRefs}>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		stateAttributesMapping={tabsStateAttributesMapping}
		props={elementProps}
		children={content}
	/>
</CompositeList>
