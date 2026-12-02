<!--
	Renders a Base UI part. The counterpart of `useRenderElement` in Base UI.

	- `tag` is the default element; `render` replaces it with another tag or a snippet.
	- `props` are the part's own props (attributes, handlers, data-* state), already merged with the
	  user's rest props by the part: internal first, user last, so the user wins.
	- `class` and `style` are the user's, resolved against `state` and merged after `props`.
	- `ref` is bound through an attachment, so it reaches the element even when a `render` snippet
	  draws it, or a component the snippet renders spreads its props.
-->
<script lang="ts" generics="State extends object">
	import type { Snippet } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import { mergeClassNames, mergeStyles, styleToString } from './merge-props.js';
	import {
		getStateAttributesProps,
		resolveClass,
		resolveStyle,
		type ClassProp,
		type RenderProp,
		type StateAttributesMapping,
		type StyleProp,
	} from './render.js';
	import { setRef, type RefLike } from './refs.js';

	let {
		tag,
		render,
		props = {},
		state = {} as State,
		stateAttributesMapping,
		class: classProp,
		style: styleProp,
		ref = $bindable(null),
		refs,
		enabled = true,
		children,
	}: {
		tag: string;
		render?: RenderProp<State> | undefined;
		props?: Record<string | symbol, unknown>;
		state?: State;
		/** Maps state to data-* attributes. Pass `false` to skip state attributes. */
		stateAttributesMapping?: StateAttributesMapping<State> | false | undefined;
		class?: ClassProp<State>;
		style?: StyleProp<State>;
		ref?: HTMLElement | null | undefined;
		/** Internal refs that also receive the element, like the ref array of `useRenderElement`. */
		refs?: ReadonlyArray<RefLike | null | undefined> | undefined;
		enabled?: boolean;
		children?: Snippet | undefined;
	} = $props();

	const refKey = createAttachmentKey();

	// Attachments that reach this element through `props` (a parent part's ref, forwarded by a
	// render snippet or a component that spreads its props). They run inside this part's own
	// attachment, after its refs, the way `useRenderElement` merges every ref into one callback:
	// all of them re-run together when any of them changes, and an outer part's ref attaches last.
	let lastForwarded: Array<(node: Element) => unknown> = [];
	const forwarded = $derived.by(() => {
		const next: Array<(node: Element) => unknown> = [];
		for (const key of Object.getOwnPropertySymbols(props)) {
			const value = props[key];
			if (key.description === '@attach' && typeof value === 'function') {
				next.push(value as (node: Element) => unknown);
			}
		}
		if (next.length === lastForwarded.length && next.every((fn, i) => fn === lastForwarded[i])) {
			return lastForwarded;
		}
		lastForwarded = next;
		return next;
	});

	// React updates `style` one property at a time, so inline properties that Base UI sets
	// imperatively (the safe-polygon `pointer-events`, popup size variables) survive a re-render.
	// Svelte writes the whole `style` attribute instead. Snapshot those foreign properties before
	// the attribute updates and put them back after it.
	let styleNode: HTMLElement | null = null;
	let managedStyleNames = new Set<string>();
	let foreignStyles: Array<[string, string, string]> = [];

	function readStyleNames(node: HTMLElement) {
		const names = new Set<string>();
		for (let i = 0; i < node.style.length; i += 1) names.add(node.style[i]);
		return names;
	}

	function attachRef(node: Element) {
		if (node instanceof HTMLElement) {
			styleNode = node;
			managedStyleNames = readStyleNames(node);
		}
		ref = node as HTMLElement;
		const cleanups = (refs ?? []).map((target) => setRef(target, node as HTMLElement));
		for (const attachment of forwarded) {
			const cleanup = attachment(node);
			if (typeof cleanup === 'function') cleanups.push(cleanup as () => void);
		}
		return () => {
			if (styleNode === node) styleNode = null;
			if (ref === node) ref = null;
			for (const cleanup of cleanups) cleanup();
		};
	}

	const outProps = $derived.by(() => {
		const stateProps =
			stateAttributesMapping === false
				? {}
				: getStateAttributesProps(state, stateAttributesMapping || undefined);
		const merged: Record<string | symbol, unknown> = { ...stateProps };
		for (const key of Reflect.ownKeys(props)) {
			if (typeof key === 'symbol' && key.description === '@attach') continue;
			merged[key] = props[key];
		}
		const resolvedClass = resolveClass(classProp, state);
		if (resolvedClass !== undefined) {
			merged.class = mergeClassNames(merged.class as never, resolvedClass);
		}
		const resolvedStyle = resolveStyle(styleProp, state);
		if (resolvedStyle !== undefined) {
			merged.style = mergeStyles(merged.style, resolvedStyle);
		}
		if (merged.style !== undefined && typeof merged.style !== 'string') {
			merged.style = styleToString(merged.style);
		}
		merged[refKey] = attachRef;
		return merged;
	});

	$effect.pre(() => {
		void outProps.style;
		const node = styleNode;
		if (!node) return;
		foreignStyles = [];
		for (let i = 0; i < node.style.length; i += 1) {
			const name = node.style[i];
			if (!managedStyleNames.has(name)) {
				foreignStyles.push([
					name,
					node.style.getPropertyValue(name),
					node.style.getPropertyPriority(name),
				]);
			}
		}
	});

	$effect(() => {
		void outProps.style;
		const node = styleNode;
		if (!node) return;
		managedStyleNames = readStyleNames(node);
		for (const [name, value, priority] of foreignStyles) {
			if (!managedStyleNames.has(name) && node.style.getPropertyValue(name) === '') {
				node.style.setProperty(name, value, priority);
			}
		}
		foreignStyles = [];
	});

	const element = $derived(typeof render === 'string' ? render : tag);
	const isVoid = $derived(
		/^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/.test(element),
	);
	const defaultAttributes = $derived(
		element === 'button' ? { type: 'button' } : element === 'img' ? { alt: '' } : {},
	);
</script>

{#if enabled}
	{#if typeof render === 'function'}
		{@render render({ ...outProps, children }, state)}
	{:else if isVoid}
		<svelte:element this={element} {...defaultAttributes} {...outProps} />
	{:else}
		<svelte:element this={element} {...defaultAttributes} {...outProps}>
			{@render children?.()}
		</svelte:element>
	{/if}
{/if}
