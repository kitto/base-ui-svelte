<!-- Fixture for tests/render-element-style.test.ts: a part whose `render` and `style` change. -->
<script lang="ts">
	import RenderElement from '../../src/internal/render-element.svelte';

	let { tag = 'div', color = 'red' }: { tag?: string; color?: string } = $props();
</script>

<RenderElement tag="div" render={tag} props={{ 'data-testid': 'part' }} style={{ color }} />
