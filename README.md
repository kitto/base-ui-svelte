# @mattpilott/base-ui-svelte

Unstyled, accessible Svelte 5 components that track [Base UI](https://base-ui.com) release by release.

**Unofficial.** Not affiliated with MUI or the Base UI team. Seeded from
[anatoliy-t7/base-ui-svelte](https://github.com/anatoliy-t7/base-ui-svelte) and extended toward
all of Base UI. See [NOTICE.md](./NOTICE.md).

> Status: pre-release, 0.x. Published as `@mattpilott/base-ui-svelte` by the Publish workflow. A module ships only once it passes the Base UI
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

## Publish

`.github/workflows/publish.yml` runs the checks, builds and publishes with npm provenance. Bump
`version` in `package.json`, merge, then push the matching tag (`git tag v0.1.0 && git push origin
v0.1.0`). It needs an `NPM_TOKEN` repository secret with publish rights on the `@mattpilott`
scope, or npm trusted publishing set up for this repository and workflow.
