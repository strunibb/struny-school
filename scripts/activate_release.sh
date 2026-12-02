#!/usr/bin/env bash
set -euo pipefail

root=$1
release=$2
live_root=${3:-}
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
# Seed shared files once from the public tree before the first managed release.
if [[ ! -L current && -n $live_root ]]; then
  [[ $live_root == /var/www/u222729/data/www/strunib.ru && -d $live_root && ! -L $live_root ]]
  for directory in media legal cases; do
    source_path="$live_root/$directory"
    [[ -d $source_path && ! -L $source_path ]] || continue
    shared_path="shared/$directory"
    [[ $directory != cases ]] || shared_path=shared/media/cases
    mkdir -p "$shared_path"
    rsync -rt --ignore-existing -- "$source_path/" "$shared_path/"
  done
fi

# These directories are managed on the hosting account outside releases.
for directory in media legal; do
  [[ ! -e "$staging/site/$directory" && ! -L "$staging/site/$directory" ]]
  mkdir -p "shared/$directory"
  ln -s "../../../shared/$directory" "$staging/site/$directory"
done
# Keep the existing student video URLs backed by host-managed files.
mkdir -p "$staging/site/cases" shared/media/cases
for video in student-{01,02,03,04,05}.mp4; do
  [[ ! -e "$staging/site/cases/$video" && ! -L "$staging/site/cases/$video" ]]
  ln -s "../../../../shared/media/cases/$video" "$staging/site/cases/$video"
done
if [[ -L current && -L current/media && -L current/legal ]] && cmp -s "$staging/SOURCE_REVISIONS" "current/../SOURCE_REVISIONS"; then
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

# Retain the active and rollback targets. Leave backups and shared files alone.
active_site=$(readlink current)
previous_site=
if [[ -L previous ]]; then
  previous_site=$(readlink previous)
  [[ $previous_site =~ ^releases/[0-9]+-[0-9]+/site$ && -d $previous_site ]]
fi
shopt -s nullglob
for managed_release in releases/*; do
  [[ $managed_release =~ ^releases/[0-9]+-[0-9]+$ && -d $managed_release && ! -L $managed_release ]] || continue
  [[ $managed_release/site != "$active_site" && $managed_release/site != "$previous_site" ]] || continue
  [[ -f $managed_release/SHA256SUMS && -f $managed_release/SOURCE_REVISIONS ]] || continue
  rm -rf -- "$managed_release"
done
