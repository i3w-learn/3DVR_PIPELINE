#!/usr/bin/env python3
"""Join the uncommitted work of many lesson worktrees into one test copy.

  python3 -I "$KIT/scripts/join.py" --dry <prefix> [<prefix> ...]          list overlaps only
  python3 -I "$KIT/scripts/join.py" <dest worktree name> <prefix> [...]     copy into .work/worktrees/<dest>

A worktree is taken when its folder name under .work/worktrees starts with one
of the prefixes and does not end in "-all". From each one every changed or new
file is taken (never node_modules, never server.log).

  * a file only ONE worktree changed is copied as it is;
  * app/src/builders/index.js gets every worktree's added lines, once each,
    after the lines main already has;
  * any other file that two worktrees changed is copied only if both copies
    are the same; otherwise it is listed and left for a person to join.

Nothing is committed. The destination must already exist (a clean worktree of
origin/main).
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
TREES = os.path.join(ROOT, '.work', 'worktrees')
INDEX = 'app/src/builders/index.js'
SKIP = ('node_modules', 'server.log')


def git(tree, *args):
    return subprocess.run(['git', '-C', tree, *args], capture_output=True, text=True, check=True).stdout


def changed(tree):
    out = git(tree, 'status', '--porcelain', '--untracked-files=all')
    files, gone = [], []
    for line in out.splitlines():
        code, path = line[:2], line[3:]
        if path.startswith('"'):
            path = path[1:-1]
        if ' -> ' in path:
            path = path.split(' -> ')[1]
        if path.split('/')[0] in SKIP or path.endswith('server.log'):
            continue
        (gone if 'D' in code else files).append(path)
    return files, gone


def main():
    args = sys.argv[1:]
    dry = args and args[0] == '--dry'
    if dry:
        args = args[1:]
        dest = None
    else:
        dest = os.path.join(TREES, args[0])
        args = args[1:]
        if not os.path.isdir(dest):
            sys.exit('no such destination: ' + dest)
    trees = sorted(n for n in os.listdir(TREES)
                   if any(n.startswith(p) for p in args) and not n.endswith('-all')
                   and os.path.isdir(os.path.join(TREES, n, 'app')))
    owners, deleted = {}, []
    for name in trees:
        files, gone = changed(os.path.join(TREES, name))
        for f in files:
            owners.setdefault(f, []).append(name)
        deleted += [(name, g) for g in gone]
    print(f'{len(trees)} worktrees, {len(owners)} different files')
    for name, g in deleted:
        print(f'DELETED in {name}: {g}')

    base = git(ROOT, 'show', 'origin/main:' + INDEX).splitlines()
    base_set = set(base)
    added, problems = [], 0
    for name in owners.get(INDEX, []):
        with open(os.path.join(TREES, name, INDEX)) as fh:
            theirs = fh.read().splitlines()
        for line in base:
            if line not in theirs:
                print(f'INDEX LINE REMOVED in {name}: {line}')
                problems += 1
        for line in theirs:
            if line not in base_set and line.strip() and line not in added:
                added.append(line)
    print(f'index.js: {len(added)} added lines from {len(owners.get(INDEX, []))} worktrees')

    copied = 0
    for f, names in sorted(owners.items()):
        if f == INDEX:
            continue
        srcs = [os.path.join(TREES, n, f) for n in names]
        if len(names) > 1:
            first = open(srcs[0], 'rb').read()
            if any(open(s, 'rb').read() != first for s in srcs[1:]):
                print(f'OVERLAP (different): {f}  <- {", ".join(names)}')
                problems += 1
                continue
            print(f'overlap (same bytes): {f}  <- {", ".join(names)}')
        if dest:
            to = os.path.join(dest, f)
            os.makedirs(os.path.dirname(to), exist_ok=True)
            shutil.copy2(srcs[0], to)
            copied += 1
    if dest:
        # every side's import lines, after the last import line main has
        last = max(i for i, line in enumerate(base) if line.startswith('import '))
        joined = base[:last + 1] + added + base[last + 1:]
        with open(os.path.join(dest, INDEX), 'w') as fh:
            fh.write('\n'.join(joined) + '\n')
        print(f'copied {copied} files and wrote {INDEX}')
    print('problems:', problems)
    sys.exit(1 if problems else 0)


main()
