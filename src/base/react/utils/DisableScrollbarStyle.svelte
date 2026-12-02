<!--
	Svelte port of `styleDisableScrollbar.getElement(nonce)` in packages/react/src/utils/styles.tsx
	@ v1.9.0. React 19 hoists the `<style href precedence>` into `<head>` and dedupes it; here each
	instance adds its own copy through `<svelte:head>`, which is equivalent CSS and SSR-safe.
	Keep the class name in sync with ./styles.ts.
-->
<script lang="ts">
	let { nonce }: { nonce?: string | undefined } = $props();
</script>

<svelte:head>
	<style {nonce}>
		.base-ui-disable-scrollbar {
			scrollbar-width: none;
		}
		.base-ui-disable-scrollbar::-webkit-scrollbar {
			display: none;
		}
	</style>
</svelte:head>
