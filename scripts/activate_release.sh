#!/usr/bin/env bash
set -euo pipefail

root=$1
release=$2
[[ $root == /* && $root != / ]]
[[ $release == rollback || $release =~ ^[0-9]+-[0-9]+$ ]]
cd "$root"
exec 9>.publish.lock
flock -x 9
[[ ! -e current || -L current ]]

if [[ $release == rollback ]]; then
  active_site=$(readlink current)
  previous_site=$(readlink previous)
  for site in "$active_site" "$previous_site"; do
    [[ $site =~ ^releases/[0-9]+-[0-9]+/site$ && -d $site ]]
  done
  [[ $active_site != "$previous_site" ]]
  (cd "$previous_site" && sha256sum --quiet --check ../SHA256SUMS)
  links=$(mktemp -d .rollback.XXXXXXXX)
  trap 'rm -rf -- "$links"' EXIT
  ln -s "$previous_site" "$links/current"
  ln -s "$active_site" "$links/previous"
  mv -Tf "$links/current" current
  mv -Tf "$links/previous" previous
  printf 'Restored %s\n' "$previous_site"
  exit 0
fi

package="incoming/$release.tar.gz"
destination="releases/$release"
mkdir -p releases
staging=$(mktemp -d "releases/.incoming.XXXXXXXX")
trap 'rm -rf -- "$staging"' EXIT
tar --extract --gzip --file "$package" --directory "$staging" --no-same-owner
(cd "$staging/site" && sha256sum --quiet --check ../SHA256SUMS)
for page in index.html struny-songs/index.html boi/index.html probnoe/index.html sitemap.xml; do
  test -s "$staging/site/$page"
done
# Public, owner-uploaded assets live outside versioned site trees.
# A package may not shadow this directory.
test ! -e "$staging/site/media" && test ! -L "$staging/site/media" || exit 1
mkdir -p shared/media
ln -s ../../../shared/media "$staging/site/media"
if [[ -L current && -L current/media ]] && cmp -s "$staging/SOURCE_REVISIONS" "current/../SOURCE_REVISIONS"; then
  rm -- "$package"
  exit 0
fi
test ! -e "$destination"
chmod 755 "$staging"
mv -- "$staging" "$destination"
# current is the web root. Keep the prior complete release for rollback.
if [[ -L current ]]; then
  previous=$(readlink current)
  [[ $previous =~ ^releases/[0-9]+-[0-9]+/site$ && -d $previous ]]
  ln -s "$previous" "$staging.previous"
  mv -Tf "$staging.previous" previous
fi
ln -s "$destination/site" "$staging.current"
mv -Tf "$staging.current" current
rm -- "$package"
