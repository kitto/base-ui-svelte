<!--
	Svelte port of packages/react/src/menu/filter-root/MenuFilterRoot.tsx and useMenuFilterRoot.ts
	@ v1.9.0. The filterable implementation of `Menu.Root`, rendered in its place when the root sits
	inside `Menu.FilterProvider`.
-->
<script lang="ts" generics="Payload">
	import MenuRootInternal from '../root/MenuRootInternal.svelte';
	import type { MenuRootProps } from '../root/MenuRoot.js';
	import type { MenuFilterProviderInternalOptions } from '../filter-provider/MenuFilterProviderContext.svelte.js';
	import MenuFilterDropdown from './MenuFilterDropdown.svelte';

	let { props }: { props: MenuRootProps<Payload> & MenuFilterProviderInternalOptions } = $props();

	// The element that keeps real focus while the list is navigated virtually.
	const virtualFocusRef: { current: HTMLElement | null } = { current: null };

	const autoHighlight = $derived(props.autoHighlight ?? false);

	const rootProps = $derived.by(() => {
		const {
			children: _children,
			value: _value,
			defaultValue: _defaultValue,
			onValueChange: _onValueChange,
			onValueCommit: _onValueCommit,
			filter: _filter,
			autoHighlight: _autoHighlight,
			locale: _locale,
			...otherProps
		} = props;
		return {
			...otherProps,
			virtualFocus: true,
			virtualFocusRef,
			allowEscape: !autoHighlight,
			resetOnPointerLeave: autoHighlight !== 'always',
			children: content,
		};
	});
</script>

{#snippet content({ payload }: { payload: Payload | undefined })}
	<MenuFilterDropdown
		value={props.value}
		defaultValue={props.defaultValue}
		onValueChange={props.onValueChange}
		onValueCommit={props.onValueCommit}
		filter={props.filter}
		{autoHighlight}
		locale={props.locale}
	>
		{@render props.children?.({ payload })}
	</MenuFilterDropdown>
{/snippet}

<MenuRootInternal props={rootProps} />
