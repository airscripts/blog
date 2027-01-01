#!/usr/bin/env bash
# Prints the commit of a version that may go online: the one that is named, or else the newest.
set -euo pipefail

wanted="${1:-}"
main="${2:-origin/main}"

fail() {
  echo "$1" >&2
  exit 1
}

if [[ -z "$wanted" ]]; then
  # Reads the whole list, because leaving a pipe early would count as a failure.
  wanted=$(git tag --merged "$main" --sort=-version:refname |
    awk '/^v[0-9]+\.[0-9]+\.[0-9]+$/ && !found { print; found = 1 }')

  if [[ -z "$wanted" ]]; then
    echo "There is no version on main yet, so nothing goes online." >&2
    exit 0
  fi
fi

[[ "$wanted" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "\"$wanted\" is not a version, such as v2.0.0."

commit=$(git rev-parse --verify --quiet "refs/tags/$wanted^{commit}") ||
  fail "There is no tag $wanted."

git merge-base --is-ancestor "$commit" "$main" ||
  fail "Version $wanted is not on main, so nobody has reviewed it."

files=$(git show "$commit:blog-web/package.json" | jq -r .version) ||
  fail "Version $wanted cannot be built this way."

[[ "v$files" == "$wanted" ]] ||
  fail "blog-web/package.json says $files in version $wanted."

echo "Version $wanted is commit $commit." >&2
echo "commit=$commit"
