# @mattpilott/base-ui-svelte

Svelte 5 port of Base UI (`mui/base-ui`). Base UI's React source and tests at the version in
`.upstream/state.json` (`targetBaseUiVersion` until the first sync) are the spec. Agents port,
review and fix; a person approves every merge.

## Commands

```bash
pnpm install
pnpm test                                  # jsdom, every test
pnpm vitest run --project unit tests/base-ui/dialog   # one module, jsdom
pnpm test:browser                          # Chromium: tests/base-ui, tests/conformance, *.browser.test.ts
pnpm check                                 # svelte-check, warnings fail
pnpm lint && pnpm fmt:check
pnpm autofix                               # Svelte autofixer on changed .svelte/.svelte.ts files
pnpm build && pnpm publint
BASE_UI_DIR=../base-ui python3 scripts/upstream/sync.py detect|repin   # monthly sync, .upstream/SYNC.md
```

In this cloud container Playwright's Chromium is at `/opt/pw-browsers`; set
`PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`. In CI run
`pnpm exec playwright install --with-deps chromium` first.

## Map

- `src/<module>/` one folder per Base UI module, one `.svelte` file per part, `types.ts`, `index.ts`.
- `src/internal/` shared internals (render element, merge props, floating, presence, focus trap, dismiss).
- `tests/*.test.ts` the inherited base-ui-svelte suite. Keep it passing; do not grow it.
- `tests/base-ui/<module>/` Base UI's tests, ported. First line names the source file and version.
- `tests/conformance/` the shared suites (`describeConformance`, popup conformance) ported from Base UI's `packages/react/test`.
- `tests/utils/` test helpers that mirror `@mui/internal-test-utils` and Base UI's `#test-utils`.
- `.upstream/map.json` Base UI module to our module, with status. `.upstream/base-ui.json` changelog triage.
- `.upstream/SYNC.md` the monthly Base UI sync (detect, triage, port, PR, release).
- `.upstream/PORTING.md` how to translate React to Svelte here. `.upstream/DIVERGENCES.md` every API difference.

## Done means

1. Base UI's tests for the unit are ported first and fail, then pass after the change, in `unit` and `browser`.
2. `pnpm check`, `pnpm lint`, `pnpm fmt:check`, `pnpm autofix` pass.
3. `.upstream/map.json` status and `baseUiVersion` are updated for the module.
4. Any API difference has a line in `.upstream/DIVERGENCES.md`.
5. The PR note lists: Base UI files ported, tests skipped with the reason for each, autofixer
   suggestions not taken and why, and the Svelte docs sections read.

## Hard rules

- Never skip, loosen or delete a test to get a pass. A test that cannot pass is `it.skip` with a
  `// DIVERGENCE:`, `// PENDING(<module>):` (needs a module not yet ported) or
  `// TODO(needs-human):` comment naming why, and is listed in the PR note.
- No API change without a line in `DIVERGENCES.md`.
- No new runtime dependency without a stated reason in the PR. Runtime deps today: `@floating-ui/dom`, `@floating-ui/utils`, `reselect` (all three are Base UI's own).
- Runes only. No `export let`, no `on:` directives, no stores for component state.
- Read the Svelte docs section (Svelte MCP `get-documentation`) for a feature before using it. Where a
  best-practice suggestion conflicts with `PORTING.md`, `PORTING.md` wins: parity comes before idiom.
- Never edit `dist/` or files a script generates.
- Do not claim affiliation with MUI or Base UI.

## Pointers

- `.upstream/PORTING.md` for conventions. Read it before porting anything.
- `.claude/skills/` official Svelte skills (`svelte-code-writer`, `svelte-core-bestpractices`).
- `.snapshot/AGENTS.md` the conventions base-ui-svelte was written with.
