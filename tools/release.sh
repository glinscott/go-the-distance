#!/bin/sh
# Tests, builds, and puts the game online: the contents of dist become the next commit on gh-pages.
set -e
cd "$(dirname "$0")/.."
npm test && npm run build
export GIT_INDEX_FILE="$PWD/.git/release-index"; rm -f "$GIT_INDEX_FILE"
(cd dist && git --git-dir=../.git --work-tree=. add -A -f .)
tree=$(git write-tree); rm -f "$GIT_INDEX_FILE"
git fetch -q origin gh-pages:refs/remotes/origin/gh-pages 2>/dev/null || true
parent=$(git rev-parse -q --verify refs/remotes/origin/gh-pages || true)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Release $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
