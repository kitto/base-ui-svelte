"""Monthly Base UI sync: which Base UI releases are newer than ours, and what each changed per module.

  BASE_UI_DIR=../base-ui python3 scripts/upstream/sync.py detect [--to vX.Y.Z] [--json F] [--body F]
  BASE_UI_DIR=../base-ui python3 scripts/upstream/sync.py repin [--to vX.Y.Z]

Reads .upstream/state.json `baseUiVersion` (the newest release fully triaged), lists Base UI's
stable tags above it (up to --to), and for each one reads its CHANGELOG.md section: every entry
under a component heading, mapped to our module through .upstream/map.json, with its PR numbers
and whether .upstream/base-ui.json already holds a triage record for it. It also sums the source
and test lines each module changed between the two tags. With GITHUB_OUTPUT set it writes
`changed`, `to` and `title`. The JSON also lists every upstream file changed in the range with
our files that port it, from their `Ported from mui/base-ui <path> @ vX.Y.Z` headers.

repin moves the header version of every port whose upstream file did not change in the range to
the new release, so the headers still naming the old one are exactly the ports left to bring up.
It does not touch state.json or map.json: those move once the release is triaged and ported.
The runbook is .upstream/SYNC.md.
"""
import fnmatch, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UP = os.path.join(ROOT, '.upstream')
TAG = re.compile(r'^v(\d+)\.(\d+)\.(\d+)$')
REPO = 'https://github.com/mui/base-ui'
# A header names one or more upstream files, a list possibly over two comment lines, anywhere
# in the file:
#   Ported from mui/base-ui packages/utils/src/store/Store.ts and ReactStore.ts @ v1.9.0
HEADER = re.compile(r'Ported from mui/base-ui ((?:(?!Ported from).)*?) @ (v\d+\.\d+\.\d+)', re.S)
TOKEN = re.compile(r'[\w.@/\[\]*-]*[/.*][\w.@/\[\]*-]*\w|[\w.@/\[\]*-]*\*')
PORTED_DIRS = ('packages/react/src/', 'packages/react/test/', 'packages/utils/src/')


def die(msg):
    sys.exit(f'sync: {msg}')


def base_dir():
    d = os.environ.get('BASE_UI_DIR') or die('set BASE_UI_DIR to a mui/base-ui checkout with tags')
    if not os.path.isdir(os.path.join(d, '.git')):
        die(f'{d} is not a git checkout')
    return d


def git(*args, ok=False):
    r = subprocess.run(['git', '-C', base_dir(), *args], capture_output=True, text=True)
    if r.returncode and not ok:
        die(f'git {" ".join(args)}: {r.stderr.strip()}')
    return None if r.returncode else r.stdout


def ver(tag):
    m = TAG.match(tag)
    return tuple(int(x) for x in m.groups()) if m else None


def slug(heading):
    s = re.sub(r'([a-z])([A-Z])', r'\1-\2', heading.strip())
    return re.sub(r'[\s_]+', '-', s).lower()


def section(tag):
    """The `## vX.Y.Z` section of CHANGELOG.md at the tag: {heading: [entry, ...]}."""
    src = git('show', f'{tag}:CHANGELOG.md', ok=True) or ''
    m = re.search(rf'^## {re.escape(tag)}\s*$(.*?)(?=^## v|\Z)', src, re.M | re.S)
    out, head = {}, None
    for line in (m.group(1) if m else '').splitlines():
        if line.startswith('### '):
            head = line[4:].strip()
            out.setdefault(head, [])
        elif head and line.startswith('- '):
            out[head].append(line[2:].strip())
        elif head and line.startswith('  ') and out[head]:
            out[head][-1] += ' ' + line.strip()
    date = re.search(r'^_(.+?)_\s*$', m.group(1), re.M) if m else None
    return out, (date.group(1) if date else None)


def module_lines(a, b, modules):
    """Lines added/removed per module between two tags: source and tests."""
    out = git('diff', '--numstat', a, b, '--', 'packages/react/src') or ''
    stats = {}
    for line in out.splitlines():
        add, rm, path = line.split('\t', 2)
        if add == '-':
            continue
        parts = path.split('/')
        if len(parts) < 4:
            continue
        mod = parts[3]
        key = mod if mod in modules else 'internal'
        kind = 'test' if re.search(r'\.(test|spec)\.tsx?$', path) else 'src'
        s = stats.setdefault(key, {'src': [0, 0], 'test': [0, 0]})
        s[kind][0] += int(add)
        s[kind][1] += int(rm)
    return stats


def tracked():
    out = subprocess.run(['git', '-C', ROOT, 'ls-files', '-z'], capture_output=True, text=True, check=True).stdout
    # The sync's own notes and this script quote headers as examples; they are not ports.
    return [p for p in out.split('\0')
            if p and not p.startswith(('node_modules/', 'dist/', '.upstream/')) and p not in ('scripts/upstream/sync.py', 'CLAUDE.md')]


def upstream_files(*refs):
    files = set()
    for ref in refs:
        files.update((git('ls-tree', '-r', '--name-only', ref, ok=True) or '').split('\n'))
    files.discard('')
    return files


def header_paths(text, files):
    """The upstream paths a header names. The first is from the repo root; a later one can be
    relative to the first one's folder or any folder above it, and can be a glob."""
    tokens = TOKEN.findall(text)
    if not tokens:
        return []
    base = os.path.dirname(tokens[0])
    out = []
    for t in tokens:
        dirs, d = [''], base
        while d:
            dirs.append(d)
            d = os.path.dirname(d)
        cands = [os.path.join(d, t) if d else t for d in reversed(dirs)] if t != tokens[0] else [t]
        hit = []
        for c in cands:
            hit = sorted(f for f in files if fnmatch.fnmatchcase(f, c)) if '*' in c else ([c] if c in files else [])
            if hit:
                break
        out += hit or [cands[0]]
    return out


def read_text(p):
    try:
        with open(os.path.join(ROOT, p), encoding='utf-8', newline='') as f:
            return f.read()
    except (UnicodeDecodeError, IsADirectoryError, FileNotFoundError):
        return None


def header_index(files):
    """upstream path -> [our paths], and our ports whose headers name an older version than
    state.json's (left by an earlier sync), from every tracked text file."""
    idx, older = {}, {}
    cur = ver('v' + json.load(open(os.path.join(UP, 'state.json')))['baseUiVersion'])
    for p in tracked():
        src = read_text(p)
        if not src or 'Ported from mui/base-ui' not in src:
            continue
        for text, version in HEADER.findall(src):
            ups = header_paths(text, files)
            for up in ups:
                idx.setdefault(up, []).append(p)
            if ver(version) < cur:
                older.setdefault(p, set()).update(ups)
    return idx, {p: sorted(u) for p, u in older.items()}


def changed_files(a, b):
    out = git('diff', '--name-status', '-M', a, b, '--', *PORTED_DIRS) or ''
    rows = []
    for line in out.splitlines():
        parts = line.split('\t')
        row = {'status': parts[0][0], 'path': parts[-1]}
        if parts[0][0] == 'R':
            row['from'] = parts[1]
        rows.append(row)
    return rows


def detect(to):
    state = json.load(open(os.path.join(UP, 'state.json')))
    cur = state.get('baseUiVersion') or die('state.json baseUiVersion is null: the first sync sets it by hand')
    cur_v = ver(f'v{cur}') or die(f'baseUiVersion {cur} is not X.Y.Z')
    modules = json.load(open(os.path.join(UP, 'map.json')))['modules']
    triaged = {(e.get('version'), str(e.get('pr'))) for e in json.load(open(os.path.join(UP, 'base-ui.json')))['entries']}
    tags = sorted((t for t in (git('tag', '--list', 'v*') or '').split() if ver(t)), key=ver)
    stop = ver(to) if to else None
    if to and not stop:
        die(f'--to {to} is not a vX.Y.Z tag')
    newer = [t for t in tags if ver(t) > cur_v and (not stop or ver(t) <= stop)]
    plan = {'from': f'v{cur}', 'to': newer[-1] if newer else f'v{cur}', 'releases': []}
    prev = f'v{cur}'
    for tag in newer:
        sec, date = section(tag)
        rel = {'tag': tag, 'date': date, 'entries': [], 'lines': module_lines(prev, tag, modules)}
        for heading, entries in sec.items():
            mod = slug(heading)
            where = mod if mod in modules else ('general' if mod == 'general-changes' else 'other')
            for e in entries:
                prs = re.findall(r'#(\d+)', e)
                rel['entries'].append({'heading': heading, 'module': mod if where == mod else where, 'text': e, 'prs': prs,
                                       'triaged': any((tag[1:], p) in triaged for p in prs)})
        plan['releases'].append(rel)
        prev = tag
    idx, older = header_index(upstream_files(plan['from'], plan['to']))
    # Ports an earlier sync left behind stay on the list until they are brought up.
    plan['older'] = older
    if newer:
        plan['files'] = [{**r, 'ours': sorted(set(idx.get(r['path'], [])) | set(idx.get(r.get('from', ''), [])))}
                         for r in changed_files(plan['from'], plan['to'])]
    return plan


def title(plan):
    rels = [r['tag'] for r in plan['releases']]
    if not rels:
        return f"Finish the Base UI {plan['from']} sync: {len(plan['older'])} ports left"
    return f'Sync Base UI {rels[0]}' if len(rels) == 1 else f'Sync Base UI {rels[0]} to {rels[-1]}'


def body(plan):
    lines = [f"Base UI released {', '.join(r['tag'] for r in plan['releases'])} since our `{plan['from']}` "
             f"([compare]({REPO}/compare/{plan['from']}...{plan['to']})). Triage and port by following `.upstream/SYNC.md`."
             if plan['releases'] else f"No Base UI release since our `{plan['from']}`. Follow `.upstream/SYNC.md` step 4 for these.", '']
    if plan.get('older'):
        lines += [f"{len(plan['older'])} ports were left at an older version by an earlier sync and still need bringing up: "
                  + ', '.join(f'`{p}`' for p in sorted(plan['older'])[:20]) + (' …' if len(plan['older']) > 20 else ''), '']
    if not plan['releases']:
        return '\n'.join(lines)
    files = plan.get('files', [])
    ported = [f for f in files if f['ours']]
    lines += [f"{len(files)} upstream files changed under {', '.join(f'`{d}`' for d in PORTED_DIRS)}. "
              f"{len(ported)} of them have ports here, whose headers move to `{plan['to']}` once ported "
              f"(`sync.py detect --json` lists them):", '']
    by_mod = {}
    for f in ported:
        parts = f['path'].split('/')
        by_mod[parts[3] if len(parts) > 4 else parts[2]] = by_mod.get(parts[3] if len(parts) > 4 else parts[2], 0) + 1
    lines += [', '.join(f'{m} {n}' for m, n in sorted(by_mod.items())), '']
    for r in plan['releases']:
        lines += [f"## {r['tag']}" + (f" ({r['date']})" if r['date'] else ''), '',
                  f"[Changelog]({REPO}/blob/{r['tag']}/CHANGELOG.md). Lines changed in `packages/react/src` since the previous tag:", '',
                  '| Module | Source +/- | Tests +/- |', '| --- | --- | --- |']
        for mod, s in sorted(r['lines'].items()):
            lines.append(f"| {mod} | +{s['src'][0]}/-{s['src'][1]} | +{s['test'][0]}/-{s['test'][1]} |")
        lines.append('')
        by = {}
        for e in r['entries']:
            by.setdefault(e['heading'], []).append(e)
        for heading, entries in by.items():
            lines += [f"### {heading}" + (f" → `src/{entries[0]['module']}`" if entries[0]['module'] not in ('general', 'other') else ''), '']
            for e in entries:
                # No links or @handles: a link to a Base UI PR puts a reference on that PR, and a
                # handle notifies its author, every month.
                text = re.sub(r'\s+by\s+@[\w-]+(?:(?:,|\s+and)\s+@[\w-]+)*\s*$', '', e['text'])
                text = re.sub(r'#(\d+)', r'`#\1`', text).replace('@', '@\u200b')
                lines.append(f"- [{'x' if e['triaged'] else ' '}] {text}")
            lines.append('')
    return '\n'.join(lines)


def out(name, value):
    gh = os.environ.get('GITHUB_OUTPUT')
    if gh:
        with open(gh, 'a') as f:
            f.write(f'{name}={value}\n')


def opt(args, name):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else None


def cmd_detect(args):
    plan = detect(opt(args, '--to'))
    changed = bool(plan['releases'] or plan['older'])
    if (j := opt(args, '--json')):
        json.dump(plan, open(j, 'w'), indent='\t')
    if (b := opt(args, '--body')):
        open(b, 'w').write(body(plan) if changed else f"Up to date with Base UI {plan['from']}.\n")
    out('changed', 'true' if changed else 'false')
    out('to', plan['to'])
    out('title', title(plan) if changed else '')
    if not changed:
        print(f"Up to date with Base UI {plan['from']}")
        return
    print(title(plan))
    if plan['older']:
        print(f"  {len(plan['older'])} ports left at an older version")
    for r in plan['releases']:
        todo = sum(1 for e in r['entries'] if not e['triaged'])
        print(f"  {r['tag']}: {len(r['entries'])} entries, {todo} to triage")


def cmd_repin(args):
    plan = detect(opt(args, '--to'))
    if not plan['releases']:
        print('nothing to re-pin')
        return
    old, new = plan['from'], plan['to']
    changed = {f['path'] for f in plan['files']} | {f['from'] for f in plan['files'] if 'from' in f}
    files = upstream_files(old, new)
    bumped = kept = 0
    for p in tracked():
        src = read_text(p)
        if not src or 'Ported from mui/base-ui' not in src:
            continue

        def bump(m):
            nonlocal bumped, kept
            ups = header_paths(m.group(1), files)
            if not ups or m.group(2) != old or any(u in changed for u in ups):
                kept += 1
                return m.group(0)
            bumped += 1
            return m.group(0)[: -len(old)] + new

        out = HEADER.sub(bump, src)
        if out != src:
            with open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='') as f:
                f.write(out)
    print(f'{old} -> {new}: {bumped} headers moved, {kept} left to port')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    {'detect': cmd_detect, 'repin': cmd_repin}.get(cmd, lambda a: die('usage: sync.py detect|repin [--to vX.Y.Z]'))(sys.argv[2:])
