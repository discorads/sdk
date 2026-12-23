#!/bin/sh
set -eu

name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
attempts="${PROMOTE_ATTEMPTS:-60}"
delay="${PROMOTE_DELAY_SECONDS:-10}"

is_available() {
  [ "$(npm view "$name@$version" version --prefer-online 2>/dev/null || true)" = "$version" ]
}

until is_available; do
  attempts=$((attempts - 1))
  if [ "$attempts" -le 0 ]; then
    echo "$name@$version is not available on npm yet. Run this job again later." >&2
    exit 1
  fi
  sleep "$delay"
done

latest=$(npm view "$name" dist-tags.latest --prefer-online)

case "$latest" in
  "$version") echo "latest already points at $version." ;;
  *-*) npm dist-tag add "$name@$version" latest ;;
  *) echo "latest stays on the stable version $latest." ;;
esac
