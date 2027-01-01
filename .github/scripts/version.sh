#!/usr/bin/env bash
# Prints the name and the commit of the version that may go online: the one that is named, or else
# the latest release.
set -euo pipefail

latest="${1:-}"
wanted="${2:-}"
main="${3:-origin/main}"

fail() {
  echo "$1" >&2
  exit 1
}

# Releases before 2.0.0 had no "v", and cannot be built this way.
if [[ "$latest" != v* ]]; then latest=""; fi

if [[ -z "$wanted" && -z "$latest" ]]; then
  echo "There is no release yet, so nothing goes online." >&2
  exit 0
fi

# A tag whose run is started again must not take the place of what came after it.
if [[ "${GITHUB_REF_TYPE:-}" == tag && -n "$latest" ]]; then
  newest=$(printf '%s\n' "$latest" "$wanted" | sort --version-sort | sed -n '$p')

  [[ "$newest" == "$wanted" ]] ||
    fail "$latest is online already. To go back, run this workflow by hand and name $wanted."
fi

wanted="${wanted:-$latest}"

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
echo "name=$wanted"
echo "commit=$commit"
