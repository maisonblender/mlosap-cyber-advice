#!/usr/bin/env node
// Renders site/ from data/advice.json. No dependencies (Node 18+).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/advice.json"), "utf8"));

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^https?:\/\//.test(u) ? u : "#");

function fmtDate(iso) {
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
function fmtDateTime(iso) {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });
  return date + ", " + time + " (Amsterdam time)";
}

const days = [...data.days].sort((a, b) => b.day - a.day);
const total = data.site.series_length_days || 30;
const latest = days[0];

const overview = days.map((d) =>
  '<li><a href="#day-' + d.day + '"><span class="ov-day">Day ' + d.day + '</span><span class="ov-topic">' + esc(d.topic) + '</span><span class="ov-date">' + esc(fmtDate(d.date)) + "</span></a></li>"
).join("\n");

const missing = [];
for (let n = 1; n <= (latest ? latest.day : 0); n++) if (!days.some((d) => d.day === n)) missing.push(n);

const entries = days.map((d) => {
  const refs = (d.references || []).length
    ? '<h3>References from the post</h3><ul class="refs">' + d.references.map((r) => '<li><a href="' + esc(safeUrl(r.url)) + '" rel="noopener noreferrer" target="_blank">' + esc(r.label) + "</a></li>").join("") + "</ul>" + (d.references_note ? '<p class="note">' + esc(d.references_note) + "</p>" : "")
    : "";
  const practice = (d.practice || []).length
    ? '<section class="added" aria-labelledby="practice-' + d.day + '"><p class="badge">Added context · not Mike\'s words</p><h3 id="practice-' + d.day + '">How to put this into practice</h3><ol>' + d.practice.map((p) => "<li>" + esc(p) + "</li>").join("") + "</ol></section>"
    : "";
  const prompt = d.prompt
    ? '<section class="prompt" aria-labelledby="prompt-' + d.day + '"><p class="badge">Added · suggested prompt</p><h3 id="prompt-' + d.day + '">Suggested prompt for an AI assistant</h3><pre id="prompt-text-' + d.day + '"><code>' + esc(d.prompt) + '</code></pre><button type="button" class="copy" data-target="prompt-text-' + d.day + '">Copy prompt</button></section>'
    : "";
  return '<article class="day" id="day-' + d.day + '" aria-labelledby="day-' + d.day + '-title">' +
    '<header class="day-head"><p class="day-num">Day ' + d.day + " of " + total + '</p><h2 id="day-' + d.day + '-title">' + esc(d.topic) + '</h2>' +
    '<p class="meta"><time datetime="' + esc(d.date) + '">' + esc(fmtDate(d.date)) + '</time> · <a href="' + esc(safeUrl(d.post_url)) + '" rel="noopener noreferrer" target="_blank">Original post by @' + esc(data.site.source_handle) + " on X</a></p></header>" +
    '<section><h3>Summary of Mike\'s advice</h3><p>' + esc(d.summary) + "</p>" + refs + "</section>" +
    practice + prompt + "</article>";
}).join("\n");

const html = [
'<!doctype html>',
'<html lang="en">',
'<head>',
'<meta charset="utf-8">',
'<meta name="viewport" content="width=device-width, initial-scale=1">',
'<title>' + esc(data.site.title) + '</title>',
'<meta name="description" content="Unofficial tracker of @' + esc(data.site.source_handle) + '\'s daily cybersecurity advice series, with practical implementation notes and suggested prompts.">',
'<meta name="robots" content="index,follow">',
'<link rel="stylesheet" href="/styles.css">',
'<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3Cpath fill=\'%231f4e79\' d=\'M16 2 4 7v8c0 7 5 13 12 15 7-2 12-8 12-15V7z\'/%3E%3C/svg%3E">',
'</head>',
'<body>',
'<a class="skip" href="#main">Skip to content</a>',
'<header class="site-head">',
'  <div class="wrap">',
'    <p class="kicker">Unofficial tracker</p>',
'    <h1>Mike\'s Daily Cybersecurity Advice</h1>',
'    <p class="lede">On 29 December 2026, <a href="' + esc(data.site.source_profile) + '" rel="noopener noreferrer" target="_blank">@' + esc(data.site.source_handle) + '</a> <a href="' + esc(data.site.series_announcement) + '" rel="noopener noreferrer" target="_blank">announced a series</a> of daily cybersecurity advice: one post a day for ' + total + ' days. This site records only those daily-advice posts, newest first, with a short summary in our own words.</p>',
'    <p class="lede">For each day we add <strong>practical steps</strong> for putting the advice to work in a small business or as an individual, and, where useful, a <strong>suggested prompt</strong> you can give an AI assistant. These additions are ours and are not Mike\'s words.</p>',
'    <p class="disclaimer">Not affiliated with, endorsed by, or written by Mike or Palantir. Always read the original post on X for his full advice.</p>',
'    <p class="progress"><strong>' + days.length + '</strong> of ' + total + ' days recorded' + (latest ? ' · latest: Day ' + latest.day + ' (' + esc(fmtDate(latest.date)) + ')' : '') + '</p>',
'  </div>',
'</header>',
'<main id="main" class="wrap">',
'  <nav class="overview" aria-labelledby="overview-title">',
'    <h2 id="overview-title">Overview</h2>',
'    <ol>',
overview,
'    </ol>',
missing.length ? '    <p class="note">Not yet recorded: ' + missing.map((n) => "Day " + n).join(", ") + '</p>' : '',
'  </nav>',
entries,
'</main>',
'<footer class="site-foot">',
'  <div class="wrap">',
'    <p>Last updated: ' + esc(fmtDateTime(data.site.last_checked)) + '. Source: public posts by <a href="' + esc(data.site.source_profile) + '" rel="noopener noreferrer" target="_blank">@' + esc(data.site.source_handle) + '</a> on X.</p>',
'    <p>Summaries are paraphrased; the original posts remain the author\'s.</p>',
'  </div>',
'</footer>',
'<script src="/app.js" defer><\/script>',
'</body>',
'</html>',
''].join("\n");

mkdirSync(join(root, "site"), { recursive: true });
writeFileSync(join(root, "site/index.html"), html);
copyFileSync(join(root, "src/styles.css"), join(root, "site/styles.css"));
copyFileSync(join(root, "src/app.js"), join(root, "site/app.js"));
writeFileSync(join(root, "site/advice.json"), JSON.stringify(data, null, 2) + "\n");
console.log("Rendered " + days.length + " day(s) to site/index.html");
