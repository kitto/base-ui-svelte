// Svelte-only: `RenderElement`'s `refs` follow `useRenderElement`'s ref array. When the array
// changes, React detaches the old refs and attaches the new ones; so must the attachment.
import { describe, expect, it } from "vitest";
import { createRenderer, screen, svelte } from "./utils/index.js";

describe("RenderElement refs", () => {
  const { render } = createRenderer();

  it("moves the element to the new ref when the refs change", async () => {
    const first: { current: HTMLElement | null } = { current: null };
    const second: { current: HTMLElement | null } = { current: null };

    const { user } = await render(
      svelte`
				<script lang="ts">
					import RenderElement from '../src/internal/render-element.svelte';
					let { first, second } = $props();
					let useFirst = $state(true);
				</script>
				<RenderElement tag="div" refs={[useFirst ? first : second]} props={{ 'data-testid': 'el' }} />
				<button type="button" onclick={() => (useFirst = false)}>Switch</button>
			`,
      { props: { first, second } },
    );

    const element = screen.getByTestId("el");
    expect(first.current).toBe(element);
    expect(second.current).toBe(null);

    await user.click(screen.getByRole("button", { name: "Switch" }));

    expect(first.current).toBe(null);
    expect(second.current).toBe(element);
  });

  // The public wrapper derives its own array from `refs`, so a new array from the parent has to
  // reach the attachment through it.
  it("moves the element to new refs passed in from the parent", async () => {
    const first: { current: HTMLElement | null } = { current: null };
    const second: { current: HTMLElement | null } = { current: null };

    const { setProps } = await render(
      svelte`
				<script lang="ts">
					import RenderElement from '../src/use-render/render-element.svelte';
					let { which } = $props();
				</script>
				<RenderElement refs={[which]} props={{ 'data-testid': 'el' }} />
			`,
      { props: { which: first } },
    );

    const element = screen.getByTestId("el");
    expect(first.current).toBe(element);

    await setProps({ which: second });

    expect(first.current).toBe(null);
    expect(second.current).toBe(element);
  });
});
