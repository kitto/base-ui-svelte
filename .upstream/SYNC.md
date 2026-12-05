# Monthly Base UI sync

How this port follows `mui/base-ui` releases after the initial port at 1.9.0. Base UI tags a
release about once a month; each sync brings every stable release newer than
`state.json` `baseUiVersion` (the newest release fully triaged and ported) in one PR.

## Who does what

- `.github/workflows/upstream-sync.yml`, 06:41 UTC on the 9th of each month and by hand from the
  Actions tab: runs `scripts/upstream/sync.py detect` and opens or updates the one open issue
  labelled `upstream-sync` with each release's changelog entries by module and the lines each
  module changed. It changes no code and needs no secret.
- A Claude Code run on the 10th picks up that issue and follows the steps below, in one PR.
- Matt reviews and merges, then publishes the release (step 7). Sync PRs are never merged by an
  agent.

## Steps

1. Read the open `upstream-sync` issue. Clone Base UI beside this repo (tags included) and branch
   `sync/base-ui-<to>` from `main` (or the branch your session is told to push to):

   ```bash
   git clone -q --filter=blob:none https://github.com/mui/base-ui ../base-ui
   BASE_UI_DIR=../base-ui python3 scripts/upstream/sync.py detect --to <to> --json ../sync.json
   ```

   `../sync.json` lists every upstream file changed in the range with our files that port it.

2. Move the headers of ports whose upstream file did not change, and commit that alone
   (`Sync: headers to <to>`):

   ```bash
   BASE_UI_DIR=../base-ui python3 scripts/upstream/sync.py repin --to <to>
   ```

   Every header still naming the old version is a port left to do: `git grep -l "@ v<from>"`.

3. Triage every changelog entry, release by release, into `.upstream/base-ui.json`:
   `{version, component, pr, summary, triage, note, ourCommit}` with `triage` one of `applies`,
   `react-only`, `already-true`, `deferred`. Find an entry's change with
   `git -C ../base-ui log --oneline --grep "(#<pr>)" v<from>..<to>`. A `react-only` or
   `already-true` needs a note saying why: a wrong one is a fix skipped without a trace.

4. Port, module by module, following `PORTING.md` and the hard rules in `CLAUDE.md`. For each port
   still at the old version, diff its upstream file across the range
   (`git -C ../base-ui diff v<from> <to> -- <path>`): test files first, seen failing in `unit` and
   `browser`, then the source. Bump the header of every file you bring up to date, and only those.
   New upstream test files for a module we port are ported too. New public API gets its
   `index.ts` export and, where it differs, a `DIVERGENCES.md` line. The oracle trick in project
   notes (run upstream's own test in `../base-ui`) settles any doubt about expected behaviour.

5. Set each module's `baseUiVersion` in `.upstream/map.json` and `state.json` `baseUiVersion` to
   `<to>` (without the `v`). Run every check in `CLAUDE.md` "Done means". `git grep "@ v<from>"`
   must come back empty except for ports listed as needs-human.

6. Bump `package.json` `version`: a minor for a Base UI minor (`0.1.x` → `0.2.0`), a patch for
   patches only. Open the PR: title from the issue, body starting with the attribution lines,
   `Closes #<issue>`, the compare link, the triage table (entry, triage, note), ports left as
   needs-human with the reason, and the `CLAUDE.md` PR note items. Post `@codex review`. Mark it
   ready once CI is green, Codex findings are answered and nothing is needs-human.

7. After Matt merges: Matt pushes tag `v<version>` on `main` (or runs Publish from the Actions tab
   on `main`). Then `kitto/fluid-functionalism-svelte` takes the new version: bump
   `@mattpilott/base-ui-svelte` in its `package.json` and the `DEPMAP` range in
   `scripts/upstream/registry.py`, regenerate `registry.json`, run its checks, one PR.

## When a port cannot be finished

Its header keeps the old version; a test that cannot pass is `it.skip` with
`// TODO(needs-human):` naming why, and the PR stays a draft until Matt settles it. The next
sync's `repin` leaves headers at older versions alone, so they stay on the to-do list.
