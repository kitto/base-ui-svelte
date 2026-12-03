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
| `open` / `defaultOpen` on a Root                   | `open = $bindable()` (see DIVERGENCES, "bind:open"), `defaultOpen`             |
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
  `describeConformance`, `popupConformanceTests`, `popupFocusPropsTests`, `dialogRootSharedTests`.
  Shared suites live in `tests/conformance/` and take components or prop bags, never JSX.
- `waitFor` drains one 0ms macrotask after it passes, like the React Testing Library wrapper Base
  UI runs under. A browser event that lands just after the awaited state (a `transitionend` after
  an animation's `finished` promise) has fired by the time the next line runs.
- `render` gives the component one reactive cell per prop, so `setProps({ a })` leaves the other
  props' readers alone, as a React re-render keeps unchanged props' identity. Pass every prop a
  test will change in the initial `render` call (as `undefined` if need be).
- `fireEvent` returns the `dispatchEvent` result synchronously (`false` when prevented).
- React's `onChange` on a text control is the DOM `input` event, so a test's
  `fireEvent.change(control, { target: { value } })` is `fireEvent.input(...)` here. Say so in the
  file's header comment.
- `ReactDOM.createPortal(children, container)` in a fixture is `<TestPortal {container}>` from
  `tests/utils`.
- A test fails on any `console.warn` or `console.error` it did not expect, as in Base UI. That
  includes Svelte's runtime warnings. A test that expects one spies on the console method.
- Fixture `children` in prop bags is a string or a snippet declared in the inline template
  (`{#snippet children()}…{/snippet}` then `popupProps={{ children }}`). A React fixture prop that
  wraps an element (`triggerWrapper={(trigger) => …}`) becomes a snippet that receives the inner
  snippet and may pass it props.
- A Base UI test about something React-only (React 17, Server Components, `StrictMode`,
  hydration warnings) is not ported. List it in the file's header comment with the reason.
- Never weaken an assertion to get a pass. If behaviour differs on purpose, skip with
  `// DIVERGENCE:` and add the line to `DIVERGENCES.md`.
- A test that needs a module not yet ported at the target version is ported in full and skipped
  with `// PENDING(<module>):` and a `// oxlint-disable-next-line vitest/no-disabled-tests` line.
  Porting that module includes unskipping its PENDING tests elsewhere (`grep -rn 'PENDING(menu'`).
  `PENDING(ssr-harness)` waits on test infrastructure instead: a `renderToString`/`hydrate` helper.
- Base UI's `*.spec.tsx` type tests go to `tests/types/`, checked by `pnpm check`. Cases that
  type-check are markup in a `.spec.svelte`; `@ts-expect-error` cases call the component's function
  type in a `.spec.ts` (`Dialog.Trigger(internals, { handle, payload })`), which infers generics as
  JSX does. A part that Base UI re-types (`AlertDialog.Trigger`) needs a generic wrapper component:
  markup only infers generics for components, not for casts.

## Svelte specifics

- Runes only. `$derived` over `$effect`-synchronised state. `$effect.pre` where Base UI uses
  `useLayoutEffect` to measure before paint.
- Context through `setContext`/`getContext` with the symbols in `src/internal/context-keys.ts`;
  expose reactive values through getters.
- Imports use `.js` extensions.
- Do not name a component variable `state` or `props`: Svelte reads them as the `$state` and
  `$props` runes' stores and fails to compile. Use `rootState`, `controlProps` and the like.
- A provider hook that calls `setContext` (`useLabelableProvider`) may be read back with
  `getContext` in the same component, so a part can both provide and consume a context.

## Porting hooks and effects

- Hooks are plain functions called during component init. Inputs that change are getters
  (`useOpenChangeComplete(() => ({ open, ref, onComplete }))`); refs are `{ current }` objects.
- `useIsoLayoutEffect(effect, getDeps)` keeps Base UI's dependency list: `getDeps` returns the
  array, the effect body runs untracked. Port the deps array as written.
- Base UI's `useValueAsRef(x)` is `useValueAsRef(() => x)`. Its `useStableCallback` helpers read
  such mirrors for the values they need.
- A closure an effect defers (a microtask, a frame, a listener, a timeout) reads values captured
  when the effect ran, as React's closures do. Capture them at the top of the effect body. Never
  read a prop or `$derived` there: after unmount it warns `derived_inert` and can be stale.
  `FloatingFocusManager.svelte` (`renderValues()`) is the worked example.
- Effect teardowns see values as they were before the write that triggered them. A teardown that
  does read-modify-write on shared state must read a plain mirror of the latest value, not the
  reactive one. `ReactStore` keeps `#latest` for this.
- A callback that writes `$state` (`version += 1`) can run inside another effect, which would then
  depend on that state. Wrap the write in `untrack`.
- Svelte runs a new `{#key}`/`{#if}` branch's effects before the old branch's teardowns, the
  reverse of React. A cleanup that clears a shared value clears it only if it still holds its own
  (`useSyncedValueWithCleanup`).
- React synthetic events bubble through portals along the component tree; DOM events do not.
  `reactTreeScope.ts` carries the component-tree ancestry through context so a press inside a
  portaled child still counts as inside its parent popup.
- On mount Svelte runs a component's `$effect`s after its children's effects and attachments, as
  React runs a parent's layout effects after its children's refs. A parent effect that reads what
  its children registered (`CompositeList`) sees all of them on its first run.
- A hook that returns getters (`{ get index() {…} }`) must not be destructured with a rest
  pattern: `const { ref, ...rest } = hook()` copies the getters' values once. Keep the object.
- React's `onFocus`/`onBlur` bubble (they listen to `focusin`/`focusout`). Where a Base UI handler
  on a container relies on that, the port uses `onfocusin`/`onfocusout`.
- A ref that reaches a part through its props (a parent part's ref, forwarded by a `render`
  snippet or by a component that spreads its props) runs inside the part's own ref attachment,
  after the part's refs, as `useRenderElement` merges refs. They re-run together. Nested composite
  items rely on this order: the outer item registers last and owns the shared node.
- A callback ref that registers a node returns a cleanup that releases only that node (React 19 ref
  cleanup semantics), because Svelte can attach a replacement element before it detaches the old.
- `ReactDOM.flushSync` is Svelte's `flushSync`. React's synthetic `click` has no `pointerType`, so
  code that reads the type uses the one recorded on `pointerdown`.

### State writes from animation frames

React renders a `setState` made inside a `requestAnimationFrame` callback in a later task, after the
browser has styled that frame. A Svelte state write flushes before the frame is styled. When the
port must clear a mount-time attribute (such as `data-starting-style`) on the next frame, write the
state from a task posted inside the frame callback (`afterNextFrame` in `useTransitionStatus`), or an
element that mounted since the last frame is never styled with the attribute and its CSS
transition does not run.
