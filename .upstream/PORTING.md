# Porting Base UI to Svelte 5

Base UI's React source is the spec. Parity first: same part names, prop names, defaults, data
attributes, CSS variables, ARIA and event reasons. Svelte idiom only where it costs nothing.
Every forced difference gets one line in `DIVERGENCES.md`.

## Order of work for a unit

1. Port the Base UI test file(s) for the unit into `tests/base-ui/<module>/`, unchanged in intent.
2. Run them. They fail.
3. Port or fix the source until they pass in `unit` (jsdom) and `browser` (Chromium).
4. Update `.upstream/map.json` and, if an API differs, `DIVERGENCES.md`.

## Component API

| Base UI (React)                                    | Here (Svelte 5)                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| `<Dialog.Root>` namespace parts                    | Same namespace object exported from `src/<module>/index.ts`                    |
| `ref` (forwardRef)                                 | `ref = $bindable(null)` on every part that renders an element                  |
| `className: string \| (state) => string`           | `class: ClassValue \| (state) => ClassValue`                                   |
| `style: CSSProperties \| (state) => CSSProperties` | `style: string \| Record<string, string \| number> \| (state) => …`            |
| `render={<a />}` (element)                         | `render="a"` (tag name) or a `render` snippet                                  |
| `render={(props, state) => <a {...props} />}`      | `{#snippet render(props, state)}<a {...props}>…</a>{/snippet}`                 |
| `children`                                         | `children` snippet. Where Base UI passes render state, the snippet receives it |
| `value` / `defaultValue` / `onValueChange`         | `value = $bindable()`, `defaultValue`, `onValueChange` (same name)             |
| `onOpenChange(open, eventDetails)`                 | Same signature, same `reason` strings                                          |
| `onClick`, `onKeyDown`                             | `onclick`, `onkeydown`. Component callback props keep Base UI's names          |
| `actionsRef`                                       | `actionsRef` prop taking `{ current }` (see DIVERGENCES if changed)            |
| `createHandle()`                                   | Same name, same methods                                                        |
| `useId`                                            | `$props.id()` in components, `useId()` in modules                              |

Every part renders through `src/internal/render-element.svelte`. It resolves `class` and `style`
functions against the part's state, merges them, applies the `ref` through an attachment (so the ref
also reaches an element drawn by a `render` snippet or a component that spreads its props), and
evaluates `render`. Parts never hand-roll `<svelte:element>`.

### Render snippet contract

The snippet receives `(props, state)`. `props` carries every attribute, handler and the ref
attachment, plus `children` when the part has content. A snippet that draws a DOM element must take
`children` out and render it:

```svelte
{#snippet render({ children, ...props })}
	<a href="/docs" {...props}>{@render children?.()}</a>
{/snippet}
```

A snippet that draws a component can spread everything, `children` included:
`{#snippet render(props)}<Button variant="ghost" {...props} />{/snippet}`.

## Tests

- One test file per Base UI test file: `src/dialog/root/DialogRoot.test.tsx` becomes
  `tests/base-ui/dialog/DialogRoot.test.ts`. First line:
  `// Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.test.tsx @ v1.9.0`.
- Keep `describe` and `it` titles verbatim so a later Base UI diff maps onto our file by title.
- JSX fixtures become inline Svelte components through the `svelte` tagged template from
  `tests/utils`. One fixture per test, written where the JSX was:

  ```ts
  const App = svelte`
    <script>
      let { onOpenChange } = $props();
    </script>
    <Dialog.Root {onOpenChange}>…</Dialog.Root>
  `;
  await render(App, { props: { onOpenChange } });
  ```

  Library namespaces (`Dialog`, `Menu`, …) are imported automatically. Templates cannot interpolate
  `${}`; pass values as props.

- Helpers mirror `@mui/internal-test-utils` and Base UI's `#test-utils` names: `createRenderer`,
  `act`, `fireEvent`, `screen`, `waitFor`, `flushMicrotasks`, `isJSDOM`, `wait`,
  `describeConformance`, `popupConformanceTests`.
- A Base UI test about something React-only (React 17, Server Components, `StrictMode`,
  hydration warnings) is not ported. List it in the file's header comment with the reason.
- Never weaken an assertion to get a pass. If behaviour differs on purpose, skip with
  `// DIVERGENCE:` and add the line to `DIVERGENCES.md`.

## Svelte specifics

- Runes only. `$derived` over `$effect`-synchronised state. `$effect.pre` where Base UI uses
  `useLayoutEffect` to measure before paint.
- Context through `setContext`/`getContext` with the symbols in `src/internal/context-keys.ts`;
  expose reactive values through getters.
- Imports use `.js` extensions.
