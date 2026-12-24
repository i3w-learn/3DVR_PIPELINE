#!/bin/sh
# gate.sh <worktree folder name>   e.g.  sh "$KIT/scripts/gate.sh" old-river
# What did this lesson worktree change? Run it on every finished job of a batch.
# A job may change only: its own new files, its lesson JSON, its build tool, its card picture and
# one import line of app/src/builders/index.js. Anything else is listed, and so is anything deleted
# and any commit (nothing is committed unless the owner asks).
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
cd "$ROOT/.work/worktrees/$1" || exit 1
echo "== $1 (HEAD $(git rev-parse --short HEAD), branch $(git branch --show-current))"
git status --porcelain --untracked-files=all | grep -v -e ' node_modules$' -e 'server.log$' -e 'nohup.out$' | awk '{print $1, $2}' | tr '\n' ';'
echo
echo "-- modified tracked files that are not index.js / a lesson / a tool / a card:"
git status --porcelain | grep '^ M\|^M ' | awk '{print $2}' | grep -v -E '^(app/src/builders/index\.js|app/lessons/|tools/build/|app/assets/lands/)' || echo "   none"
echo "-- deleted:"; git status --porcelain | grep -E '^ ?D' || echo "   none"
echo "-- commits ahead of origin/main: $(git rev-list --count origin/main..HEAD)"
