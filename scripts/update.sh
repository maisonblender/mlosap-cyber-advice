#!/usr/bin/env bash
# Render the site from data/advice.json and publish it to GitHub Pages.
# Usage: ./scripts/update.sh ["commit message"]
set -euo pipefail
cd "$(dirname "$0")/.."

node scripts/build.mjs

# Validate: data parses, every day has a source post URL, rendered page contains each day.
node -e '
const d = JSON.parse(require("fs").readFileSync("data/advice.json","utf8"));
const html = require("fs").readFileSync("site/index.html","utf8");
for (const x of d.days) {
  if (!/^https:\/\/x\.com\/mlosap\/status\/\d+$/.test(x.post_url)) throw new Error("Bad post_url for day " + x.day);
  if (!html.includes("id=\"day-" + x.day + "\"")) throw new Error("Day " + x.day + " missing from render");
}
console.log("Validated " + d.days.length + " day(s)");
'

if [ ! -d .git ]; then
  echo "No git repo here; run git init and add the remote first (see UPDATE.md)." >&2
  exit 1
fi

git add -A
if git diff --cached --quiet; then
  echo "Nothing changed; skipping commit and push."
else
  git -c user.name="maisonblender" -c user.email="maisonblender@users.noreply.github.com" commit -q -m "${1:-Update daily cybersecurity advice tracker}"
  git push -q origin HEAD:main
  echo "Pushed source to origin/main."
fi

# Publish the rendered site to the gh-pages branch (served by GitHub Pages).
git fetch -q origin gh-pages 2>/dev/null || true
tmp=$(mktemp -d)
cp -R site/. "$tmp"/
touch "$tmp/.nojekyll"
git -C "$tmp" init -q -b gh-pages
git -C "$tmp" add -A
git -C "$tmp" -c user.name="maisonblender" -c user.email="maisonblender@users.noreply.github.com" commit -q -m "Publish site $(date -u +%Y-%m-%dT%H:%MZ)"
git -C "$tmp" push -q --force "$(git remote get-url origin)" gh-pages:gh-pages
rm -rf "$tmp"
echo "Published site/ to gh-pages."

URL="https://maisonblender.github.io/mlosap-cyber-advice/"
for i in $(seq 1 12); do
  sleep 10
  code=$(curl -s -o /tmp/mlosap-check.html -w "%{http_code}" "$URL?v=$(date +%s)")
  if [ "$code" = "200" ] && grep -q "days recorded" /tmp/mlosap-check.html; then
    latest=$(node -e 'const d=require("./data/advice.json");console.log(Math.max(...d.days.map(x=>x.day)))')
    if grep -q "id=\"day-$latest\"" /tmp/mlosap-check.html; then
      echo "Live and up to date: $URL (HTTP 200, Day $latest present)"
      exit 0
    fi
  fi
done
echo "Pushed, but $URL did not show the latest day within 2 minutes. Check GitHub Pages build status." >&2
exit 2
