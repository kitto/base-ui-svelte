# Measured size of the port

Measured 2026-12-02 by `scripts/measure.py`, after Menu and Dialog were ported at Base UI 1.9.0.
This measurement replaces the plan's assumption that a Svelte port needs 55 to 65 percent of
React's lines. On 2026-12-03 the shared internals gained Base UI's `packages/utils`, which moved
the totals below.

## The ratio

Every ported file names its React source in its header, so the two sides can be compared file
for file. Physical lines, comments included, tests excluded on both sides.

| Ported so far     | React  | Svelte | Ratio |
| ----------------- | ------ | ------ | ----- |
| Component modules | 6,705  | 6,585  | 0.98  |
| Shared internals  | 16,807 | 16,899 | 1.01  |
| Total             | 23,512 | 23,484 | 1.00  |

Component modules come out at 0.98 of React, not 0.6, counting each module's `types.ts` (the
prop and state types Base UI keeps inside its part files). Ported files keep Base UI's comments and
structure line for line (PORTING.md), and runes save little over hooks once the logic is the
same. The shared internals (floating-ui-react, utils, internals, merge-props, and Base UI's
`packages/utils`) are plain TypeScript and come out at about 1.0.

## The snapshot

The snapshot's Menu and Dialog were 3,022 lines. Porting them at 1.9 deleted or rewrote 2,565 of
those, about 85 percent. The snapshot saved the folder layout, the part names and the tests'
shape. It did not save much code. Expect the same for the other modules: budget each one as a
port from Base UI's source, with the snapshot as a guide.

## What is left

| Still to port                         | React  | Svelte, projected |
| ------------------------------------- | ------ | ----------------- |
| The other 18 of the first 20 modules  | 29,207 | 28,700            |
| The other 19 of the second 20 modules | 17,645 | 17,300            |
| Shared internals                      | 7,652  | 7,700             |
| Total                                 | 54,504 | 53,700            |

The plan estimated 7,000 to 11,000 Svelte lines for the first 20 modules and 2,000 to 3,500 for
the rest. The measurement says about 28,700 and 17,300, plus 7,700 of internals the plan counted
as mostly done. With Menu and Dialog, the whole package comes to about 77,000 lines of Svelte.

Tests are on top. Base UI's tests for the first 20 modules are 127,138 lines. Menu's and Dialog's
are 25,705 lines in React and 14,640 ported, a ratio of 0.57. That counts 85 skipped cases (DIVERGENCE, PENDING
or TODO(needs-human)) next to 302 running ones; a skipped case is a stub of a line or two, so the
ratio for fully ported tests is higher. Why the rest shrinks is not measured.

## How to read it

These are sizes, not durations. Re-run `scripts/measure.py` after each module;
the ratio should hold within a few points, and if it drifts the projection moves with it.
