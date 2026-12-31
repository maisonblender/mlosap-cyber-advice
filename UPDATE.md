# Updating the tracker (daily)

Source folder: `/workspace/mlosap-cyber-advice`
Public site: https://maisonblender.github.io/mlosap-cyber-advice/
Repo: https://github.com/maisonblender/mlosap-cyber-advice (source on `main`; GitHub Pages serves the `gh-pages` branch)

## 1. Find new daily-advice posts by @mlosap

Use the X connector (read-only). Fetch his recent posts, e.g. `get_users_posts` for user id `158848552` (@mlosap) since the last check, with `note_tweet`/long-post text.

Only include posts that belong to the daily advice series, usually titled **"Day N of Cybersecurity advice - <topic>"**. Day 1 was the 2/2 self-reply "Today - Filter your DNS." (https://x.com/mlosap/status/2137969340271989192). Ignore replies, jokes and other posts.
Useful search: `from:mlosap "Cybersecurity advice"`.

If no new day appeared, still update `site.last_checked` only if you want the footer to reflect the check; otherwise do nothing.

## 2. Add the day to `data/advice.json`

Append an object to `days` (order does not matter; the site sorts newest first):

```json
{
  "day": 3,
  "date": "2026-12-31",
  "posted_at": "2026-12-31T17:35:00Z",
  "topic": "<topic from the post title>",
  "post_url": "https://x.com/mlosap/status/<id>",
  "summary": "<short faithful summary in our own words; no full republication, brief quotes only>",
  "references": [{ "label": "<name>", "url": "https://..." }],
  "practice": ["<step 1>", "<step 2>"],
  "prompt": "<copy-paste prompt, or omit if it does not make sense>"
}
```

Then set `site.last_checked` to the current time in ISO UTC (e.g. `2027-01-01T08:00:00Z`).

Rules: never invent advice; every entry must come from a post you actually read. Summaries are paraphrases. "practice" and "prompt" are our added context and are labelled that way on the site.

## 3. Render and publish (one command)

```bash
cd /workspace/mlosap-cyber-advice
./scripts/update.sh "Add Day 3"
```

The script renders `site/` with `node scripts/build.mjs`, validates the data, commits and pushes the source to `main` (gh is logged in as `maisonblender`), publishes the contents of `site/` to the `gh-pages` branch, and checks that the public URL returns 200 and contains the newest day.

To only render locally: `node scripts/build.mjs` (output in `site/`).

## Hosting notes

Vercel (team `maisonblenders-projects`) was the first choice, but creating a new project there failed with 403 "You don't have permission to create a project", and the box has no Vercel CLI login or token. The site is therefore hosted on GitHub Pages from the public repo above. If Vercel project creation becomes possible, the `site/` folder is plain static files (including `site/vercel.json`) and can be deployed as-is.
