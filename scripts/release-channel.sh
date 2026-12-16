#!/bin/sh
set -eu

tag="$1"
version=$(node -p "require('./package.json').version")

if [ "$tag" != "v$version" ]; then
  echo "Tag $tag does not match version $version in package.json." >&2
  exit 1
fi

case "$version" in
  *-*) echo beta ;;
  *) echo latest ;;
esac
