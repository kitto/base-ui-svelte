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
v0.1.0`). The tag has to be on `main`; the workflow refuses one that isn't.

Tags only move forward: a version above the current `latest` becomes `latest`, a prerelease
(`0.2.0-rc.1`) above the current `next` becomes `next`, and anything lower (a backport) goes out as
`backport`. Publishes run one at a time, and one stops if npm can't say what the tags are now.
Push one release tag at a time: GitHub holds only one publish waiting, so a tag pushed while
another waits cancels the waiting one, and that run needs a re-run from the Actions tab.

It needs an `NPM_TOKEN` repository secret: a granular access token with read and write on the
`@mattpilott` scope and **Bypass two-factor authentication** ticked, because the workflow can't
answer a 2FA prompt. Trusted publishing can replace the token only once the package exists on
npm, so the first release needs the token (or a first publish by hand: `dist/` isn't tracked, so
run `pnpm install && pnpm build` before `npm publish`). After that, set up
trusted publishing for this repository and `publish.yml` on npmjs.com and delete the secret. The
workflow runs `npm publish` directly, so where npmjs.com offers staged publishing as the
default, allow direct publishing for this trusted publisher too.
