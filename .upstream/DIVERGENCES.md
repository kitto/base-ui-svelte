# Divergences from Base UI

Every place our public API differs from Base UI React, and why. One line each, grouped by module.
The API parity script reads this file.

## All modules

- `className` is `class`, and accepts Svelte's `ClassValue` (string, array, object) as well as a state function. Svelte's attribute name.
- `style` also accepts a CSS string. Svelte elements take string styles.
- `render` takes a tag name or a snippet `(props, state)`. React elements cannot be cloned in Svelte.
- The props a `render` snippet receives are typed loosely (`any` values) so they spread onto any element. Base UI types them as the part's element props, so `props.href` on `PreviewCard.Trigger` is `string | undefined` there.
- DOM event props are lowercase (`onclick`). Svelte's event attribute names. Component callbacks (`onOpenChange`) keep Base UI's names.
- `ref` is a bindable prop. Svelte has no forwardRef.
- bind:open: `open` is bindable on every Root that takes it (AlertDialog, Autocomplete, Collapsible, Combobox, ContextMenu, Dialog, Drawer, Menu and its submenus, Popover, PreviewCard, Select, Tooltip), as base-ui-svelte's was. On change the new value is also written to the prop unless `onOpenChange` cancels it; Base UI leaves the prop to the parent, so a controlled `open` that is passed without binding it is overridden locally until the parent passes a new value. To keep a value the way Base UI keeps a controlled prop, bind it through a setter that does nothing: `bind:open={() => open, () => {}}`, and update `open` in `onOpenChange`. The ported tests that rely on a fixed controlled `open` do this. The binding has to reach the Root directly: a wrapper's rest props (`let { ...props } = $props()`, then `{...props}`) pass the value but drop the setter. A binding that starts as `undefined` leaves the Root uncontrolled, as an `undefined` `open` does in Base UI (controlled is fixed at mount), so the bound variable is not written and a later write is ignored: start it at `false`.
- Internal leave handlers listen to native `pointerleave` and `mouseleave`. React derives them from `pointerout` and `mouseout`, so a dispatched `pointerout` alone reaches them in Base UI and not here. Real pointers fire both, so user-facing behavior matches.
- Namespaced types (`Dialog.Root.Props`, `Dialog.Root.Actions`) are flat exports (`DialogRootProps`, `DialogRootActions`). Svelte components cannot carry type namespaces.

## CSPProvider

- `CspProvider` is also exported as an alias of `CSPProvider`, with `CspContext` and `CspProviderProps` as aliases of the 1.9 types. Kept for base-ui-svelte compatibility.
- `useNonce()` is also exported: it reads the nonce from the nearest `CSPProvider`. Base UI keeps its CSP context internal. Kept for base-ui-svelte compatibility.

## DirectionProvider

- `useDirection()` returns the direction when the calling component initialises, as base-ui-svelte's did, and does not update when the provider's `direction` changes. Base UI's hook re-renders the caller. Base UI parts read the direction through an internal getter and follow changes.
- `DirectionContext` (the context's `{ direction }` shape) is also exported. Kept for base-ui-svelte compatibility.

## Dialog and AlertDialog

- `createHandle` is also exported at the module root as an alias of `createDialogHandle` / `createAlertDialogHandle`, for base-ui-svelte compatibility. `Dialog.createHandle` is unchanged.

## Menu

- `Menu.CheckboxItem` `checked` and `Menu.RadioGroup` `value` are bindable (PORTING.md). On change the new value is also written to the prop, so a controlled prop that is not bound is overridden locally until the parent passes a new value; Base UI keeps it fixed.
- `Menu.CheckboxItem` and `Menu.RadioItem` `children` snippets receive the item state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `Menu.Root` `children` is a snippet that receives `{ payload }`, in place of Base UI's payload render function.
- `createHandle` is also exported at the module root as an alias of `createMenuHandle`. `Menu.createHandle` is unchanged.
- `Menu.FilterProvider` `value` is bindable (PORTING.md). A typed query is also written to the prop unless `onValueChange` changes it, so a `value` passed without binding it is overridden locally; Base UI keeps it until the parent updates it.
- A filtered-out item renders nothing, and a Svelte snippet's text can't be read without rendering it, so an item keeps matching the text it last rendered. Pass `label` to match text that changes while the item is hidden.
- A label set inside a `render` snippet of `Menu.Popup` or `Menu.List` is not seen when the part resolves its `aria-labelledby`, so both labels end up on the element. Pass `aria-label` to the part. An `id` set inside the snippet is read off the rendered element, as Base UI reads it off the render element.
- React bubbles a portaled submenu's events through the component tree. A filterable `Menu.Popup` receives `focusin` and `keydown`, and a filterable `Menu.List` receives `keydown`, from the submenus nested in it through a document listener that runs after the submenu's own handlers and stops when one of them stops propagation. Other events follow the DOM, so a handler passed to the parent popup does not see a submenu's pointer events. The listener is on the parent popup's document, so a submenu portaled into another document (an iframe `container`) does not reach it.

## ContextMenu

- `ContextMenu.Viewport` (with `ContextMenuViewportProps` and `ContextMenuViewportState`) is also exported, as `Menu.Viewport`. Base UI 1.9's ContextMenu has no `Viewport` part. Kept for base-ui-svelte compatibility.
- The `ContextMenuContext` type from base-ui-svelte is no longer exported. Base UI keeps its root context internal.
- `ContextMenu.Separator` is the shared `Separator`, as in Base UI; base-ui-svelte had a ContextMenu-specific one.
- Menu's divergences apply to the shared parts (bindable `checked` and `value`, item `children` snippets).

## Menubar

- `openOnHover` and `closeDelay` from base-ui-svelte are removed. Base UI 1.9 opens menubar menus on hover once one is open, and has no menubar close delay.
- The `MenubarContext` type from base-ui-svelte is no longer exported. Base UI keeps it internal.
- `MenubarOrientation` is also exported, as an alias of `Menu.Root.Orientation`. Kept for base-ui-svelte compatibility.

## Field

- `Field.Control` `value` is bindable (PORTING.md). A controlled control writes the typed value back to the prop unless `onValueChange` cancels the change; Base UI leaves the prop to the parent. A binding that starts `undefined` leaves the control uncontrolled, as `value={undefined}` does in Base UI, so typing does not write to it; start the bound variable at `''`.
- `Field.Error` `children` is a snippet that replaces the message. Without it the part renders the message, or a `<ul>` when there are several, as Base UI's default children do.
- `Field.Validity` `children` is a snippet that receives the validity state, in place of Base UI's render function child.

## Form

- `onSubmit` is the DOM `onsubmit` prop and `noValidate` is `novalidate`. Svelte's event and attribute names. `onFormSubmit` keeps Base UI's name and signature.

## Checkbox

- `Checkbox.Root` `checked` is bindable (PORTING.md). On change the new value is also written to the prop unless `onCheckedChange` cancels it; Base UI leaves the prop to the parent. A grouped parent checkbox does not write back.
- `Checkbox.Root` `children` snippet receives the root state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.

## CheckboxGroup

- `CheckboxGroup` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent.

## Radio

- `Radio.Root` `children` snippet receives the root state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `Radio.Root` and `RadioGroup` `inputRef` is a bindable element, not a React ref. Swapping an object ref for another, or a callback ref for another, has no counterpart: the binding always holds the current input, and it is `null` once that input unmounts.

## RadioGroup

- `RadioGroup` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent. A parent that passes `value` without binding it and then removes the checked radio sees the group keep the written value, so Base UI's "tab stop moves to the checked radio when the highlighted radio is removed" case differs.

## Button

- `Button` `children` snippet receives the button state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.

## Select

- `Select.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent. A parent that passes `value` without binding it and never mirrors `onValueChange` sees the selection stick where Base UI snaps back to the prop.
- `Select.Root` `inputRef` is a bindable element, not a React ref.
- `Select.Root` `items` labels are text or a snippet, in place of a React node.
- `Select.Value` `children` is a snippet that receives the value, in place of Base UI's render function. `placeholder` is text or a snippet.
- The types `SelectItemContext`, `SelectGroupContext`, `SelectValue`, `SelectItemsProp` and `SelectCollectionItem` from base-ui-svelte are no longer exported. `SelectContext` is kept and is now the root store type.
- base-ui-svelte's behaviour changed to Base UI 1.9's: `Select.Value` shows the raw value unless Root gets `items` or `itemToStringLabel`, `onValueChange`'s second argument is change event details (not the DOM event), `Select.Separator` renders `role="presentation"`, and the closed popup stays mounted (hidden) after its first open.
- Popup content portals into a separate Svelte root, which updates after the Root's effects. List navigation retries its first highlight once more than Base UI to wait for the portaled items to register.
- A press on content that a nested portal (not a Base UI popup) moves out of `Select.Popup`'s DOM counts as an outside press. React portals keep their React parent, so Base UI treats it as inside.
- A `disabled` change reaches items before their next click is handled. React runs descendant ref callbacks before the Root syncs `disabled` into its store, so one click can still commit in Base UI.
- A controlled reopen in the same tick as `actions.unmount()` can be closed again by the unmount's queued focus return (TODO(needs-human), see the skipped SelectRoot test). React runs that focus return before the popup remounts.

## Separator

- `SeparatorOrientation` is also exported, as an alias of `Orientation`. Kept for base-ui-svelte compatibility.

## Slider

- `Slider.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent.
- `Slider.Thumb` forwards `onfocus`, `onblur`, `onkeydown` and `tabindex` (Svelte's DOM prop names) to its nested input, where Base UI takes `onFocus`, `onBlur`, `onKeyDown` and `tabIndex`. React's `onChange` on that input is the DOM `input` event.
- `Slider.Thumb` `inputRef` is a bindable element, not a React ref.
- `Slider.Value` `children` is a snippet that receives `(formattedValues, values)`, as Base UI's render function does. base-ui-svelte passed `(formattedValue, value)`.
- `Slider.Thumb` and `Slider.Indicator` treat the render before mount as hydrating, in place of React's `useIsHydrating`. With `thumbAlignment="edge"` a client-only mount keeps the thumb and indicator hidden until mount, where Base UI shows them on the first client render; both end visible at the same position.
- `SliderContext` is also exported: the root context type. Its base-ui-svelte shape (`percentage`, `claimThumbIndex`, `setThumbValue`, …) is gone. `SliderOrientation` and `SliderValue` stay as type aliases.
- base-ui-svelte's parts differed and now follow Base UI: the thumb is a `<div>` around an `input type="range"` that carries the slider semantics (was a `<span role="slider">`), `Slider.Value` is an `<output>` (was a `<span>`), `Slider.Label` is a `<div>`, the root no longer sets `dir`, and `thumbCollisionBehavior` defaults to `push` (was `none`).

## Switch

- `Switch.Root` `checked` is bindable (PORTING.md). On change the new value is also written to the prop unless `onCheckedChange` cancels it; Base UI leaves the prop to the parent.
- `Switch.Root` `children` snippet receives the root state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `Switch.Root` `inputRef` is a bindable element, not a React ref.
- `SwitchContext` is also exported, as an alias of `SwitchRootState`. Kept for base-ui-svelte compatibility.

## Toggle

- `Toggle` `pressed` is bindable (PORTING.md). On change the new value is also written to the prop unless `onPressedChange` cancels it; Base UI leaves the prop to the parent. A grouped toggle does not write back.
- `Toggle` `children` snippet receives the toggle state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.

## ToggleGroup

- `ToggleGroup` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent.
- `ToggleGroup` `children` snippet receives the group state plus the pressed `value`. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `ToggleGroupOrientation` is also exported, as an alias of `Orientation`. Kept for base-ui-svelte compatibility.

## Progress

- `Progress.Value` `children` is a snippet `(formattedValue, value)` in place of Base UI's render function. Svelte has no function children.
- `ProgressContext` is also exported, the type of the root context. Kept for base-ui-svelte compatibility.

## Meter

- `Meter.Value` `children` is a snippet `(formattedValue, value)` in place of Base UI's render function. Svelte has no function children.
- `MeterContext` is also exported, the type of the root context. Kept for base-ui-svelte compatibility.

## Avatar

- `Avatar.Image` takes Svelte's attribute names (`srcset`, `crossorigin`, `referrerpolicy`, `onload`, `onerror`) in place of React's (`srcSet`, `crossOrigin`, `referrerPolicy`, `onLoad`, `onError`).
- `Avatar.Image` with `keepMounted` re-reads the rendered element when `render` changes. A render snippet is one function for the component's life, so a `src` set only inside the snippet does not reset the status; pass `src` to `Avatar.Image`.
- `AvatarContext` is also exported, the type of the root context. Kept for base-ui-svelte compatibility.

## Collapsible

- `Collapsible.Root` `children` is a snippet that receives the root state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `CollapsibleContext` is also exported, the type of the root context. Kept for base-ui-svelte compatibility.
- `Collapsible.Panel` has no `React.Activity` handling. Svelte has no way to hide a subtree while keeping its state, so the replay guards for revealed panels do not apply.

## Accordion

- `Accordion.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent.
- `Accordion.Root` `children` is a snippet that receives the root state, and `Accordion.Item` `children` one that receives the item state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `AccordionContext`, `AccordionItemContext` and `AccordionOrientation` are also exported: the root and item context types and the orientation type. Kept for base-ui-svelte compatibility.
- `Accordion.Panel` has no `React.Activity` handling, as for `Collapsible.Panel`.

## Tabs

- `Tabs.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent.
- `Tabs.Root` `children` is a snippet that receives the root state, and `Tabs.Tab` `children` one that receives the tab state. Kept for base-ui-svelte compatibility; Base UI's children take no arguments.
- `TabsContext` and `TabsOrientation` are also exported: the root context type and the orientation type. Kept for base-ui-svelte compatibility.
- `Tabs.Indicator` `renderBeforeHydration` renders its inline script until the component mounts, so it is in the server HTML and in the first client render, then removed. Base UI stubs the script body out of client bundles through a `browser` export condition; here the script text ships to the client too (about 1.3 kB).
- `Tabs.Tab` ignores `click` events from the secondary mouse button. React drops these before `onClick` runs, so Base UI never sees them; Svelte handlers do, so the tab checks `event.button` itself.

## OTPField

- `OTPField.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent. A parent that passes `value` without binding it and never mirrors `onValueChange` sees the change stick, so completion and focus follow it where Base UI waits for the parent.
- `OTPField.Root` `autoComplete` and `inputMode` keep Base UI's camelCase names; the slots and hidden input render them as `autocomplete` and `inputmode`.
- `OTPField.Input` handlers are Svelte's DOM event props, and React's `onChange` is `oninput`. `focus` and `blur` are not cancelable DOM events, so a consumer's `preventDefault()` in `onfocus`/`onblur` does not stop the part's own handling as it does through React's synthetic events; `event.preventBaseUIHandler()` does.
- `OTPFieldContext` is also exported: the root context type. Its base-ui-svelte shape (`slots`, `registerInput`, `setSlot`, …) is gone, as are the base-ui-svelte type names `OtpFieldRootProps`, `OtpFieldInputProps` and `OtpFieldSeparatorProps`.
- base-ui-svelte's API differed and now follows Base UI: `length` is required (was 6 by default), `onComplete` is `onValueComplete`, `onValueChange` and `onValueInvalid` take `(value, eventDetails)`, `validationType` defaults to `numeric` and adds `alpha`, `mask` is a boolean, the `type`, `pattern` and `autoFocus` root props and the `Input` `index` prop are gone, the named hidden input is a visually hidden `type="text"` input (was `type="hidden"`), and `OTPField.Separator` is the shared `Separator` (no default `-` content, no `aria-hidden`).

## Popover

- `Popover.Root` `children` is a snippet that receives `{ payload }`, in place of Base UI's payload render function.
- `createHandle` is also exported at the module root as an alias of `createPopoverHandle`. `Popover.createHandle` is unchanged.
- `PopoverContext` (the root context type) and `PopoverModal` (`boolean | 'trap-focus'`) are also exported as types. Kept for base-ui-svelte compatibility.

## PreviewCard

- `PreviewCard.Root` `children` is a snippet that receives `{ payload }`, in place of Base UI's payload render function.
- `createHandle` is also exported at the module root as an alias of `createPreviewCardHandle`. `PreviewCard.createHandle` is unchanged.
- `PreviewCardContext` is also exported: the root context type. Kept for base-ui-svelte compatibility.

## ScrollArea

- The style element that hides the native scrollbar is rendered through `<svelte:head>`. Base UI renders `<style href precedence>`, which React 19 hoists into the head and deduplicates; here each Root adds its own copy. Same rules and nonce.
- `ScrollAreaContext` is also exported: the root context type. Kept for base-ui-svelte compatibility. `ScrollAreaOrientation` is kept for the same reason.
- `ScrollArea.Root` hover tracking listens for the native `pointerenter`, so a dispatched `pointerover` alone does not set `data-hovering`. React derives `onPointerEnter` from `pointerover`.

## NavigationMenu

- `NavigationMenu.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop, so a controlled `value` that is not bound is overridden locally until the parent passes a new value; Base UI keeps it fixed.
- `NavigationMenuContext` (the root context type), `NavigationMenuItemContext` and `NavigationMenuOrientation` are also exported as types. Kept for base-ui-svelte compatibility.
- `NavigationMenu.Content` moves into the viewport by mounting its subtree there with `mount()`, as `FloatingPortal` does. Events inside it follow the DOM; presses in popups nested in it count as inside the menu through the React tree scope (see `reactTreeScope.ts`).

## NumberField

- `NumberField.Root` `value` is bindable (PORTING.md). On change the new value is also written to the prop unless `onValueChange` cancels it; Base UI leaves the prop to the parent. A parent that passes `value` without binding it and never mirrors `onValueChange` sees typed text stick, so blur reports no further change where Base UI reports the typed value again.
- `NumberField.Root` `inputRef` is a bindable element, not a React ref.
- `NumberField.Root` `children` is a snippet that receives the root state.
- `NumberField.Root` `defaultValue` also takes `null`, as base-ui-svelte did. It means the same as leaving it out.
- `NumberField.Input` handlers are Svelte's DOM event props, and React's `onChange` is `oninput`. `focus` and `blur` are not cancelable DOM events, so a consumer's `preventDefault()` in `onfocus`/`onblur` does not stop the part's own handling as it does through React's synthetic events; `event.preventBaseUIHandler()` does.
- `NumberField.ScrubAreaCursor` is moved into the owner document's `body` by a ref, in place of `ReactDOM.createPortal`.
- `NumberFieldContext` is also exported: the root context type. Its base-ui-svelte shape (`increment`, `startScrub`, `canIncrement`, …) is gone.
- base-ui-svelte's defaults differed and now follow Base UI: `smallStep` is 0.1 (was 1), `snapOnStep` is `false` (was `true`), the hidden input is `type="number"` (was `type="hidden"`), and the input's `inputmode` is `numeric` except on iOS (was `decimal`).

## Toast

- Toast content that Base UI types as a React node (`title`, `description`, `actionProps.children`, and the `children` of `Toast.Title`, `Toast.Description` and `Toast.Action`) is a `ToastNode` here: text, a number or a snippet. `ToastNode` is exported as a type.
- `Toast.Title`, `Toast.Description` and `Toast.Action` decide whether to render from their `render` and content: a `render` snippet always counts as content (what it draws is only known once it runs), and Base UI's childless render element (`render={<div />}`) is a tag-name `render`, which renders only with content.
- `useToastManager().toasts` is a getter. Destructuring `toasts` from the result loses reactivity; destructure inside `$derived` or read `manager.toasts`.
- `createToastManager` and `useToastManager` are also exported at the package root, and `ToastData`, `ToastAddInput`, `ToastUpdateInput`, `ToastUpdateArg`, `ToastPromiseOptions`, `ToastActionPropsData` and `ToastTransitionStatus` stay as type aliases of the 1.9 types. `ToastContext` (the provider store type) and `ToastObjectActionProps` are also exported. Kept for base-ui-svelte compatibility.
- base-ui-svelte's own manager API is gone: `Toast.Provider` takes `toastManager` (not `toaster`), a manager no longer holds `toasts` or takes options (`ToastManagerOptions` is removed), and a string promise result fills `description`, not `title`, as in Base UI.

## Toolbar

- `Toolbar.Root` `children` is a snippet that receives the root state (`{ disabled, orientation }`), as base-ui-svelte passed `{ orientation }`.
- `Toolbar.Input` `value` is bindable, as in base-ui-svelte. Base UI's input takes only the native `value` attribute. base-ui-svelte's `onValueChange` is removed: Base UI has none, and `oninput` covers it.
- `Toolbar.Button` with a `render` snippet forwards `disabled` only when it is `true`. React drops `disabled={false}` on a DOM element; a Svelte spread would write `disabled="false"` onto a custom element, which makes it unfocusable.
- `ToolbarContext` is also exported: the root context type (`{ disabled, orientation }`). Its base-ui-svelte shape (item registry, `moveFocus`, `getTabIndex`) is gone, since navigation runs through the composite root as in Base UI.

## Tooltip

- `Tooltip.Root` `children` is a snippet that receives `{ payload }`, in place of Base UI's payload render function.
- `createHandle` is also exported at the module root as an alias of `createTooltipHandle`. `Tooltip.createHandle` is unchanged.
- `TooltipContext` is also exported: the root context type. Kept for base-ui-svelte compatibility.
- A trigger's delegated `onmouseover` runs only for events whose `composedPath()` includes the trigger. Svelte's event delegation walks the composed path; React's does not, so an event with an empty composed path reaches a Base UI trigger and not this one. Real events always carry a path.

## Combobox

- `Combobox.Root` `value` and `inputValue` are bindable (PORTING.md). On change the new value is also written to the prop unless the change callback cancels it or updates the parent's state itself (accepting, remapping or reverting the change); Base UI leaves the prop to the parent. A parent that passes `value` without binding it and never updates it in `onValueChange` sees the change stick where Base UI snaps back to the prop, so a controlled value that refuses a change or survives clearing the input needs `onValueChange` to write the kept value.
- A `value` or `inputValue` binding that starts `undefined` leaves `Combobox.Root` uncontrolled for that prop, as `value={undefined}` does in Base UI, so changes are not written to it (the same rule as `Field.Control`). Start the bound variable at `null` (`value`, single), `[]` (`value`, multiple) or `''` (`inputValue`).
- `Combobox.Root` `inputRef` is a bindable element, not a React ref.
- `Combobox.List` takes an `item` snippet, which receives each filtered item and its index, in place of Base UI's function child. Plain `children` still render as given. `Combobox.Collection` `children` is the same kind of snippet.
- `Combobox.List` and `Combobox.Collection` key each item by the item itself (by index when the list repeats an item), standing in for the `key` a React function child sets.
- `Combobox.Value` `children` is a snippet that receives the selected value, in place of Base UI's render function. `placeholder` is text or a snippet.
- `Combobox.useFilteredItems()` returns `{ filteredItems }` as a getter object; read `.filteredItems` where Base UI reads the array.
- `Combobox.useFilter()` and `createItems()` accessors are plain functions. React memoizes the filter and item labels by their inputs; a Svelte caller that wants them to follow reactive inputs wraps the call in `$derived`. A label accessor that reads a plain (non-reactive) variable is not recomputed when an unrelated prop such as `locale` changes.
- `useFilter` is also exported at the package root (the combobox filter), as base-ui-svelte did.
- Root callbacks read the values of the last flush, as React's stable callbacks read the last render's.
- A press on content that a nested portal (not a Base UI popup) moves out of `Combobox.Popup`'s DOM counts as an outside press. React portals keep their React parent, so Base UI treats it as inside.
- An item's pointer-leave highlight reset listens to the native `pointerleave`. React derives `onPointerLeave` from `pointerout`, so a dispatched `pointerout` alone resets the highlight in Base UI only.
- The types `ComboboxItemContext`, `ComboboxChipContext`, `ComboboxGroupContext`, `ComboboxValue`, `ComboboxCollectionItem` and `ComboboxItemsProp` from base-ui-svelte are no longer exported. `ComboboxContext` is kept and is now the root store type.
- base-ui-svelte's behaviour changed to Base UI 1.9's: `Combobox.Item` has no `label` prop (labels come from Root `items` or `itemToStringLabel`), `Combobox.Label` labels `Combobox.Trigger`, and `Combobox.Clear` unmounts while there is nothing to clear instead of setting `data-hidden`.

## Autocomplete

- Autocomplete's parts are Combobox's under another name, as in Base UI, so Combobox's divergences apply to them.
- `Autocomplete.Root` `value` is bindable (PORTING.md), with the same write-back rule as `Combobox.Root` `inputValue`. `inputRef` is a bindable element.
- `Autocomplete.Value` `children` is a snippet that receives the input value, in place of Base UI's render function.
- `Autocomplete.Label`, `Autocomplete.ItemIndicator` and the types `AutocompleteLabelProps`, `AutocompleteItemIndicatorProps`, `AutocompleteContext`, `AutocompleteItemContext` and `AutocompleteGroupContext` from base-ui-svelte are removed: Base UI 1.9's Autocomplete has none of them.
- base-ui-svelte's behaviour changed to Base UI 1.9's: `value` is the input value (base-ui-svelte's `value` was a selected item and `onInputChange` reported the text), `openOnInputClick` defaults to `false`, and `Autocomplete.Item` has no `label` prop.

## useRender

- `useRender` is the `RenderElement` component (`@mattpilott/base-ui-svelte/use-render`), not a hook that returns an element: Svelte components cannot return markup from a function. Its props are `useRender`'s parameters, and it renders the element in place.
- `ref` is a bindable element (`bind:ref`). The array form of `ref` is the `refs` prop, which takes one ref or an array of `{ current }` objects or callbacks.
- `render` takes a tag name (`render="span"`) or a snippet of `(props, state)` instead of a React element or a function. Spread `props` on the snippet's element; it carries the ref as an attachment.
- `props.className` is `props.class`. `class` and `style` passed in `props` join the way `mergeProps` joins them; `class` is not resolved against state, as in Base UI.
- `enabled={false}` renders nothing, where Base UI returns `null`.
- Types are `RenderElementProps`, `RenderElementState`, `RenderElementRenderProp`, `RenderElementRenderProps` and `RenderElementComponentProps` instead of the `useRender` namespace. `useRender.ElementProps` is dropped: use `svelte/elements` attribute types.

## Drawer

- Drawer is built on the Dialog root and reuses Dialog's parts, as in Base UI: `Drawer.Trigger`, `Drawer.Portal`, `Drawer.Title`, `Drawer.Description` and `Drawer.Close` are the Dialog parts, so Dialog's divergences apply to them.
- `createHandle` and `Handle` are also exported at the module root as aliases of `createDrawerHandle` and `DrawerHandle`, and `DrawerSnapPointChangeEventDetails` as an alias of `DrawerRootSnapPointChangeEventDetails`, for base-ui-svelte compatibility. `Drawer.createHandle` and `Drawer.Handle` are unchanged.
- `Drawer.Root` `children` is a snippet that receives `{ payload }`, in place of Base UI's function child. `actionsRef` is a `{ current }` object.
- Context values (`DrawerRootContext`, `DrawerProviderContext`, `DrawerViewportContext`, `DrawerVirtualKeyboardContext`) are created once and expose reactive fields as getters. Destructuring them loses reactivity; read fields where they are used or inside `$derived`.
- Event handler props are Svelte's DOM event props (`onpointerdown`, `ontouchstart`). Svelte delegates touch and pointer events and walks `event.composedPath()`, so an event whose path does not include the viewport never reaches its handlers; React walks the fiber tree from `event.target`. Events inside a nested portal follow the DOM, so a key or touch in content portaled out of `Drawer.Popup` does not bubble to it as it does through a React portal.
- Layout and passive effects run in one Svelte effect phase, so callbacks that Base UI orders before descendant passive effects (nested presence, frontmost height, swipe-area registration) run in Svelte's effect order.
- `Drawer.Root` renders no element, as in Base UI; attributes passed to it are ignored.
- base-ui-svelte's own Drawer API is gone and the parts follow Base UI 1.9: `Drawer.Provider` takes no `swipeDirection`, `Drawer.VirtualKeyboardProvider` renders no element, so `--drawer-keyboard-inset` is now set on `Drawer.Viewport` instead of the provider's wrapper (the provider also scrolls focused fields into view), `Drawer.SwipeArea` opens by swiping only (a click does nothing), and the popup sets no `aria-modal`. The types `DrawerContext`, `DrawerRefs`, `DrawerSwipeVisual`, `DrawerSwipeMode`, `DrawerProviderContext` and `DrawerVirtualKeyboardContext` are removed, and `DrawerHandle` is now Base UI's `DrawerHandle` class (`Drawer.createHandle()`), not a `PopupHandle` alias.
