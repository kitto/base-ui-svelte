"""Measures the port: React lines ported against the Svelte lines that port them, and projects the rest.

    BASE_UI_DIR=../base-ui python3 scripts/measure.py

A Svelte file counts as ported when its header names `packages/react/src/<path>`; the React side
is the files it names. Lines are physical lines (`wc -l`), comments included, tests excluded, on
both sides. Base UI must be checked out at the version in .upstream/state.json.
"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(os.environ.get('BASE_UI_DIR', '../base-ui'), 'packages/react/src')
# Base UI's public utils package, which the React package's hooks build on: shared code too.
UTILS = os.path.join(os.environ.get('BASE_UI_DIR', '../base-ui'), 'packages/utils/src')
UTILS_GROUP = '@base-ui/utils'
if not os.path.isdir(BASE):
    sys.exit(f'measure: no Base UI source at {BASE}; set BASE_UI_DIR')
SHARED = ['internals', 'floating-ui-react', 'utils', 'use-render', 'unstable-use-media-query', 'types']
modules = json.load(open(os.path.join(ROOT, '.upstream/map.json')))
modules = modules.get('modules', modules)
# Utility modules such as merge-props are shared code, not component modules.
SHARED += [m for m, v in modules.items() if v.get('group') == 'utility' and m not in SHARED]
SHARED.append(UTILS_GROUP)


def lines(path):
    return open(path, encoding='utf-8').read().count('\n')


def source_path(s):
    # A utils file is kept as `utils:<path>`, a React file as its path under BASE.
    return os.path.join(UTILS, s[len('utils:') :]) if s.startswith('utils:') else os.path.join(BASE, s)


def react_lines(d, base=BASE):
    total = 0
    for root, _, files in os.walk(os.path.join(base, d)):
        # Only directories under the module count: BASE_UI_DIR itself may be named `test-…`.
        if any(part.startswith('test') for part in os.path.relpath(root, base).split(os.sep)):
            continue
        for f in files:
            if f.endswith(('.ts', '.tsx')) and not re.search(r'\.(test|spec)\.|\.d\.ts$', f):
                total += lines(os.path.join(root, f))
    return total


# Svelte files that port a React file without naming it in their header, because they replace it
# rather than translate it line by line.
COUNTERPARTS = {
    'src/internal/render-element.svelte': ['internals/useRenderElement.tsx'],
}

ported = defaultdict(lambda: [set(), 0])
def named(prefix, text):
    """The sources a header names after `prefix`, with the shorthand that names more files in
    the same folder after the first: `packages/utils/src/store/Store.ts and ReactStore.ts`."""
    out = []
    for m in re.finditer(prefix + r'([\w\-/.]+\.tsx?)((?:(?:,| and) [\w\-.]+\.tsx?)*)', text):
        first = m.group(1)
        folder = first.rsplit('/', 1)[0] + '/' if '/' in first else ''
        out.append(first)
        out += [folder + name for name in re.findall(r'[\w\-.]+\.tsx?', m.group(2))]
    return out


for root, _, files in os.walk(os.path.join(ROOT, 'src')):
    for f in files:
        if not f.endswith(('.ts', '.svelte')) or '.test.' in f:
            continue
        path = os.path.join(root, f)
        text = open(path, encoding='utf-8').read()
        # The header names the file, and so does a `Ported from` line further down where a file
        # ports a second one after its own code (render.ts and getStateAttributesProps).
        sources = COUNTERPARTS.get(os.path.relpath(path, ROOT)) or list(
            dict.fromkeys(
                named(r'packages/react/src/', text[:600])
                + named(r'Ported from mui/base-ui packages/react/src/', text)
            )
        )
        if not sources:
            utils = named(r'packages/utils/src/', text[:600])
            if utils:
                ported[UTILS_GROUP][0].update('utils:' + u for u in utils)
                ported[UTILS_GROUP][1] += lines(path)
                continue
            # A ported module's `types.ts` holds the prop and state types that Base UI keeps inside
            # its part files, so it counts toward that module with no React file of its own.
            module = os.path.basename(root)
            if f == 'types.ts' and modules.get(module, {}).get('baseUiVersion'):
                ported[module][1] += lines(path)
            continue
        group = sources[0].split('/')[0]
        ported[group][0].update(sources)
        # A React-port file can also port a utils file further down (usePopupViewport carries
        # usePreviousValue): it counts with this file's group, whose Svelte lines include it.
        ported[group][0].update(
            'utils:' + u for u in named(r'packages/utils/src/', text)
        )
        ported[group][1] += lines(path)

print(f"{'ported':22} {'react':>7} {'svelte':>7} ratio")
done_react = done_svelte = 0
by_kind = {'module': [0, 0], 'shared': [0, 0]}
for group, (sources, svelte) in sorted(ported.items()):
    react = sum(lines(source_path(s)) for s in sources if os.path.exists(source_path(s)))
    done_react += react
    done_svelte += svelte
    kind = by_kind['shared' if group in SHARED else 'module']
    kind[0] += react
    kind[1] += svelte
    print(f'{group:22} {react:7} {svelte:7} {svelte / max(react, 1):.2f}')
print(f"{'total':22} {done_react:7} {done_svelte:7} {done_svelte / done_react:.2f}")
ratio = {k: s / r for k, (r, s) in by_kind.items() if r}
print('ratio:', ', '.join(f'{k} {v:.2f}' for k, v in ratio.items()))

first = [m for m, v in modules.items() if v.get('group') == 'first-20']
others = [
    m
    for m, v in modules.items()
    if v.get('group') != 'first-20' and m not in SHARED and os.path.isdir(os.path.join(BASE, m))
]
hardened = {m for m, v in modules.items() if v.get('baseUiVersion')}


def todo(names):
    # A module that is not hardened may already have some files ported; those are in `done`.
    return sum(
        react_lines(m)
        - sum(lines(os.path.join(BASE, s)) for s in ported[m][0] if os.path.exists(os.path.join(BASE, s)))
        for m in names
        if m not in hardened
    )


shared_total = sum(react_lines(s) for s in SHARED if s != UTILS_GROUP) + react_lines('', UTILS)
shared_done = by_kind['shared'][0]
rows = [
    ('first 20 modules', todo(first), ratio.get('module', 1)),
    ('other modules', todo(others), ratio.get('module', 1)),
    ('shared internals', max(shared_total - shared_done, 0), ratio.get('shared', 1)),
]
print(f"\n{'still to port':22} {'react':>7} {'svelte':>7}")
for name, react, r in rows:
    print(f'{name:22} {react:7} {round(react * r):7}')
print(f"{'total':22} {sum(r for _, r, _ in rows):7} {round(sum(r * x for _, r, x in rows)):7}")
