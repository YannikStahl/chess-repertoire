#!/bin/sh
# Build the phone study app and publish it to the gh-pages branch, which
# GitHub Pages serves at https://<user>.github.io/chess-repertoire/.
# The app contains no data: it syncs with the private data repo using the
# token each device was given (Sync → Set up your phone).
set -e
cd "$(dirname "$0")"
REMOTE=$(git -C .. remote get-url origin)
npm run build:phone
tmp=$(mktemp -d)
cp -r dist-phone/. "$tmp"
touch "$tmp/.nojekyll"
cd "$tmp"
git init -q -b gh-pages
git add -A
git commit -qm "Phone app build $(date -u +%Y-%m-%dT%H:%MZ)"
git push -q -f "$REMOTE" gh-pages
cd - >/dev/null
rm -rf "$tmp"
echo "Published. GitHub Pages updates within a minute or two."
