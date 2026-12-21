#!/bin/sh
# Install (or update) the study-reminder workflow in the private data repo:
# .github/workflows/study-reminder.yml and the bundled sender .github/reminder/remind.cjs.
# Run it again after changing the planner, so reminders keep matching the app.
#
# Once, the workflow needs the VAPID private key as a repository secret:
#   gh secret set VAPID_PRIVATE_KEY -R YannikStahl/chess-repertoire-data < private-key-file
# (its public half is VITE_VAPID_PUBLIC_KEY in frontend/.env.phone). With a new
# key pair, phones re-subscribe by themselves the next time the app opens.
set -e
cd "$(dirname "$0")/.."
DATA_REPO=${DATA_REPO:-git@github.com:YannikStahl/chess-repertoire-data.git}
KEY=$(sed -n 's/^VITE_VAPID_PUBLIC_KEY=//p' frontend/.env.phone)
[ -n "$KEY" ] || { echo "No VITE_VAPID_PUBLIC_KEY in frontend/.env.phone" >&2; exit 1; }
node tools/build-reminder.mjs
tmp=$(mktemp -d)
git clone -q --depth 1 "$DATA_REPO" "$tmp/data"
mkdir -p "$tmp/data/.github/workflows" "$tmp/data/.github/reminder"
sed "s|__VAPID_PUBLIC_KEY__|$KEY|" tools/reminder/study-reminder.yml > "$tmp/data/.github/workflows/study-reminder.yml"
cp tools/.cache/remind.cjs "$tmp/data/.github/reminder/remind.cjs"
cd "$tmp/data"
git add .github
if git diff --cached --quiet; then
  echo "The reminder workflow is already up to date."
else
  git commit -qm "Study reminder workflow (installed by tools/deploy-reminder.sh)"
  git push -q origin HEAD:main
  echo "Installed the reminder workflow in the data repo."
fi
cd - >/dev/null
rm -rf "$tmp"
