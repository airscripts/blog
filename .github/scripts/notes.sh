#!/usr/bin/env bash
# Prints the notes of a version for its release on GitHub, taken from CHANGELOG.md.
set -euo pipefail

version="${1:?Name a version, such as v2.0.0.}"
version="${version#v}"
changelog="${2:-CHANGELOG.md}"

awk -v version="$version" '
  BEGIN { heading = "## [" version "]" }

  index($0, heading) == 1 {
    found = 1
    date = substr($0, length(heading) + 1)
    sub(/^ - /, "", date)
    print "## blog@v" version " | " date "\n"
    next
  }

  # The next version ends the notes, and so do the links at the end of the file. Versions before
  # 2.0.0 have a larger heading.
  found && /^(##? |\[[^]]+\]: )/ { exit }

  found && (hasText || $0 != "") {
    hasText = 1
    print
  }

  END {
    if (!hasText) {
      print "CHANGELOG.md says nothing about version " version "." > "/dev/stderr"
      exit 1
    }
  }
' "$changelog"
