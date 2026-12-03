<!--
	Ported from mui/base-ui packages/react/src/internals/PrehydrationScript.tsx @ v1.9.0
	Renders an inline script that runs before Svelte hydrates, used by components that need to
	position server-rendered content ahead of hydration (e.g. `Tabs.Indicator`).

	Svelte has no `useIsHydrating`: the element renders on the server and through the first client
	render, then unmounts once mounted. On a client-only mount the script is inserted as HTML, which
	the browser never runs, so it is inert for that one render, as on React 17 in Base UI.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { useCSPContext } from './csp-context/CSPContext.js';

	let { script }: { script: string } = $props();

	const csp = useCSPContext();

	let isHydrating = $state(true);

	onMount(() => {
		isHydrating = false;
	});

	function escapeAttribute(value: string) {
		return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
	}

	// Split so the component's own markup never contains a closing script tag.
	const html = $derived(
		`<script${csp.nonce ? ` nonce="${escapeAttribute(csp.nonce)}"` : ''}>${script}</` + 'script>',
	);
</script>

{#if isHydrating}
	<!-- The script is Base UI's own constant, and the nonce is escaped above. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html html}
{/if}
