<!-- Stands in for Base UI's `<NumberFieldScrubAreaContext.Provider value={…}>` in the tests. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		setNumberFieldScrubAreaContext,
		type NumberFieldScrubAreaContext,
	} from '../../../../src/base/react/number-field/scrub-area/NumberFieldScrubAreaContext.js';

	let { value, children }: { value: NumberFieldScrubAreaContext; children?: Snippet } = $props();

	setNumberFieldScrubAreaContext({
		get isScrubbing() {
			return value.isScrubbing;
		},
		get isTouchInput() {
			return value.isTouchInput;
		},
		get isPointerLockDenied() {
			return value.isPointerLockDenied;
		},
		get scrubAreaCursorRef() {
			return value.scrubAreaCursorRef;
		},
	});
</script>

{@render children?.()}
