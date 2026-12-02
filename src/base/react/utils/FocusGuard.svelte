<!-- Svelte port of packages/react/src/utils/FocusGuard.tsx @ v1.9.0 -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { platform } from '../../utils/platform/index.js';
	import { visuallyHidden } from '../../utils/visuallyHidden.js';
	import { styleToString } from '../../../internal/merge-props.js';
	import { setRef, type RefLike } from '../../../internal/refs.js';

	let {
		refs,
		...props
	}: HTMLAttributes<HTMLSpanElement> & {
		/** Refs that receive the span. */
		refs?: ReadonlyArray<RefLike<HTMLSpanElement> | null | undefined>;
	} = $props();

	let role = $state<'button' | undefined>();

	$effect(() => {
		// Unlike NVDA and JAWS, VoiceOver's virtual cursor triggers `onFocus` as
		// it moves — but only on focusable/role-button elements through WebKit's
		// NSAccessibility path. Setting `role="button"` lets the focus trap catch
		// the cursor.
		if (platform.screenReader.voiceOver && platform.engine.webkit) {
			role = 'button';
		}
	});

	function attach(node: HTMLSpanElement) {
		const cleanups = (refs ?? []).map((ref) => setRef(ref, node));
		return () => cleanups.forEach((cleanup) => cleanup());
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span
	{...props}
	{@attach attach}
	style={styleToString(visuallyHidden)}
	aria-hidden={role ? undefined : true}
	tabindex={0}
	{role}
	data-base-ui-focus-guard=""
></span>
