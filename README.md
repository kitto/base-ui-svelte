# @kitto/base-ui-svelte

Unstyled, accessible Svelte 5 components that track [Base UI](https://base-ui.com) release by release.

**Unofficial.** Not affiliated with MUI or the Base UI team. Seeded from
[anatoliy-t7/base-ui-svelte](https://github.com/anatoliy-t7/base-ui-svelte) and extended toward
all of Base UI. See [NOTICE.md](./NOTICE.md).

> Status: pre-release. Nothing is published yet. A module ships only once it passes the Base UI
> tests ported for it, in jsdom and in real Chromium. Progress per module is in
> [`.upstream/map.json`](./.upstream/map.json).

## How it stays in sync

Base UI's React source is the spec. Each Base UI release is triaged entry by entry
(`.upstream/base-ui.json`), and every entry that applies to Svelte is ported tests first. Agents do
the porting and review; a person approves every merge.

## Develop

```bash
pnpm install
pnpm test             # jsdom
pnpm test:browser     # real Chromium (pnpm exec playwright install chromium first)
pnpm check            # svelte-check, warnings fail
pnpm lint && pnpm fmt:check
pnpm autofix          # Svelte's official autofixer on changed files
pnpm build && pnpm publint
```

## License

MIT. See [LICENSE](./LICENSE).
