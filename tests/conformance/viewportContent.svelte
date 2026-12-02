<!--
	`renderContent` snippets for viewportConformanceTests. Snippets cannot be declared in
	TypeScript, so the suite imports them from here.
-->
<script module lang="ts">
	export {
		contentDiv,
		payloadImages,
		plainContent,
		contentPayloadDiv,
		contentPayload,
		contentString,
	};
</script>

{#snippet contentDiv(_payload: unknown)}
	<div data-testid="content">Content</div>
{/snippet}

{#snippet payloadImages(payload: unknown)}
	{#if payload === 'first'}
		<img data-testid="payload-image-1" src="about:blank" alt="Preview 1" />
	{/if}
	{#if payload === 'second'}
		<img data-testid="payload-image-2" src="about:blank" alt="Preview 2" />
	{/if}
{/snippet}

{#snippet plainContent(_payload: unknown)}Content{/snippet}

{#snippet contentPayloadDiv(payload: unknown)}
	<div data-testid="content">Content {payload as number}</div>
{/snippet}

{#snippet contentPayload(payload: unknown)}Content {payload as number}{/snippet}

{#snippet contentString(payload: unknown)}Content {String(payload)}{/snippet}
