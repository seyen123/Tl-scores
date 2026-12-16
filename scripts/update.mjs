#!/usr/bin/env node
// Builds public/feed.json for the Team Liquid score widget from the Liquipedia (LPDB v3) API,
// and posts big moments (series wins, titles, playoff series going live) to Slack.
// Node 18+, no dependencies.
//
// Environment:
//   LIQUIPEDIA_API_KEY  required for live data (header: "Authorization: Apikey <key>")
//   PREV_FEED_URL       the currently published feed.json, used to spot what changed
//   SLACK_WEBHOOK_URL   optional Slack incoming webhook for alerts
//   WIDGET_URL          optional link added to Slack alerts
//   TEAM_NAMES          optional comma list of Liquipedia team names to follow
//   USER_AGENT          optional; Liquipedia asks API clients to identify themselves
//   YOUTUBE_API_KEY     optional; finds highlight and full-match videos on YouTube
//   LIQUIPEDIA_ICS_URL  optional; your Liquipedia calendar export (liquipedia.net/calendar) for upcoming matches
//   CLAUDE_FEED_URL     optional; TSV export of the link-shared Google Sheet the hourly Claude check writes the feed into
//   TL_YT_CHANNELS      optional; YouTube channels (UC... IDs or @handles) whose new uploads play on the office TVs
//                       (default: the main Team Liquid channel plus the official team and region channels below)
//   TL_YT_MAX_AGE_DAYS  optional; only uploads from the last N days play on the TVs as "new" (default 7)
//   YT_DAILY_CAP        optional; YouTube quota units the updater may use per day (default 8000 of Google's 10,000)
//
// Flags (for testing): --fixture=file.json  --prev=file.json  --now=ISO  --out=path  --dry (no Slack)

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const [k, ...v] = a.replace(/^--/, "").split("=");
  return [k, v.length ? v.join("=") : true];
}));
const OUT = args.out || "public/feed.json";
const NOW = args.now ? Date.parse(args.now) : Date.now();
const API_KEY = process.env.LIQUIPEDIA_API_KEY || "";
const SLACK = args.dry ? "" : process.env.SLACK_WEBHOOK_URL || "";
const WIDGET_URL = process.env.WIDGET_URL || "";
const UA = process.env.USER_AGENT || "TeamLiquidScoresWidget/1.0 (internal Team Liquid tool)";
const TEAMS = (process.env.TEAM_NAMES || "Team Liquid,Team Liquid PH,Team Liquid Brazil,Team Liquid Alienware")
  .split(",").map(s => s.trim()).filter(Boolean);
const WIKIS = {
  dota2: "dota2", counterstrike: "cs2", leagueoflegends: "lol", valorant: "val", rainbowsix: "r6",
  mobilelegends: "mlbb", rocketleague: "rl", overwatch: "ow", apexlegends: "apex", honorofkings: "hok"
};
const GAME_NAMES = { dota2: "Dota 2", cs2: "CS2", lol: "LoL", val: "VALORANT", r6: "R6 Siege", mlbb: "MLBB", rl: "Rocket League", ow: "Overwatch", apex: "Apex", hok: "Honor of Kings", sc2: "StarCraft II", chess: "Chess" };
const YT_KEY = process.env.YOUTUBE_API_KEY || "";
const ICS_URL = process.env.LIQUIPEDIA_ICS_URL || "";
const https = u => typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u.trim()) ? u.trim() : null;
const ytSearch = q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
const MAX_RECENT = 30, MAX_UPCOMING = 30, LIVE_WINDOW_H = 10;
// Official Team Liquid channels (checked on YouTube, Dec 2026): main, then team and region channels.
const TL_CHANNELS = ["UCdtXkZSNEv1EW8UZJBAPYKQ", "@TeamLiquidLoL", "@TeamLiquidCS", "@TeamLiquidVALORANT", "@teamliquiddota",
  "@TeamLiquidR6", "@TeamLiquidChess", "@TeamLiquidMMO", "@TeamLiquidApex", "@teamliquidPH", "@TeamLiquidID", "@TeamLiquidValorantBR"];
const YT_CHANNELS = (process.env.TL_YT_CHANNELS ? process.env.TL_YT_CHANNELS.split(",") : TL_CHANNELS).map(s => s.trim())
  .filter(c => /^UC[\w-]{22}$/.test(c) || /^@[\w.-]{3,40}$/.test(c)).slice(0, 16);

// Every request gets a timeout: a single hung connection used to stall the whole run until GitHub killed it.
const _fetch = globalThis.fetch;
const fetch = (u, o = {}) => _fetch(u, { ...o, signal: o.signal || AbortSignal.timeout(o.timeoutMs || Number(process.env.FETCH_TIMEOUT_MS) || 20000) });
// YouTube allows 10,000 quota units a day; searches cost 100, the uploads check 2. Stay well under it.
const YT_DAILY_CAP = Number(process.env.YT_DAILY_CAP) || 8000;
const today = () => new Date(NOW).toISOString().slice(0, 10);
const quota = { day: today(), units: 0 };
const ytSpend = n => { quota.units += n; };
const ytCan = n => quota.units + n <= YT_DAILY_CAP;

const num = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0; };
const strip = s => String(s ?? "")
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
  .replace(/'{2,}/g, "").replace(/<[^>]*>/g, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
const sentence = s => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s;
const tsOf = m => Date.parse(m.start || (m.date ? m.date + "T12:00:00Z" : "")) || 0;

function parseDate(s) {
  if (!s || /^0000/.test(s)) return null;
  const t = Date.parse(String(s).replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? "" : "Z"));
  return Number.isFinite(t) ? t : null;
}
function isTL(name) {
  const n = String(name || "").toLowerCase();
  return TEAMS.some(t => t.toLowerCase() === n);
}

/* ---------- Liquipedia ---------- */
async function lpdb() {
  const since = new Date(NOW - 21 * 864e5).toISOString().slice(0, 10);
  const until = new Date(NOW + 7 * 864e5).toISOString().slice(0, 10);
  const teams = TEAMS.map(t => `[[opponent::${t}]]`).join(" OR ");
  const u = new URL("https://api.liquipedia.net/api/v3/match");
  u.searchParams.set("wiki", Object.keys(WIKIS).join("|"));
  u.searchParams.set("conditions", `(${teams}) AND [[date::>${since}]] AND [[date::<${until}]]`);
  u.searchParams.set("order", "date DESC");
  u.searchParams.set("limit", "100");
  const r = await fetch(u, { headers: { Authorization: `Apikey ${API_KEY}`, "User-Agent": UA, Accept: "application/json" } });
  const body = await r.text();
  if (!r.ok) throw new Error(`Liquipedia HTTP ${r.status}: ${body.slice(0, 300)}`);
  const j = JSON.parse(body);
  if (Array.isArray(j.error) && j.error.length) throw new Error(`Liquipedia error: ${JSON.stringify(j.error).slice(0, 300)}`);
  return Array.isArray(j.result) ? j.result : [];
}

function toMatch(rec) {
  const ops = Array.isArray(rec.match2opponents) ? rec.match2opponents : [];
  if (ops.length !== 2) return null;
  const i = ops.findIndex(o => isTL(o.name));
  if (i < 0) return null;
  const me = ops[i], them = ops[1 - i];
  const start = parseDate(rec.date);
  if (!start) return null;
  const finished = Number(rec.finished) === 1 || rec.finished === true;
  const status = finished ? "final" : start > NOW ? "upcoming" : NOW - start < LIVE_WINDOW_H * 36e5 ? "live" : null;
  if (!status) return null;
  const game = WIKIS[rec.wiki] || "other";
  const bd = rec.match2bracketdata && typeof rec.match2bracketdata === "object" ? rec.match2bracketdata : {};
  const stage = sentence(strip(bd.title || bd.header || bd.inheritedheader || rec.section || ""));
  const tl = num(me.score), op = num(them.score);
  const games = (Array.isArray(rec.match2games) ? rec.match2games : []).map(g => {
    const w = String(g.winner) === String(i + 1) ? "tl" : g.winner && !["0", ""].includes(String(g.winner)) ? "op" : null;
    const x = { w };
    const map = strip(g.map);
    if (map && !/^map ?\d+$/i.test(map)) x.map = map;
    const sc = Array.isArray(g.scores) ? g.scores : [];
    if (sc.length === 2 && sc.every(v => v !== "" && v != null && Number.isFinite(Number(v)))) { x.tl = num(sc[i]); x.op = num(sc[1 - i]); }
    if (g.length && String(g.length) !== "0") x.len = String(g.length);
    const gv = https(g.vod);
    if (gv) x.vod = gv;
    return x;
  }).filter((g, n, all) => g.w || (status === "live" && n === all.findIndex(z => !z.w))).slice(0, 9);
  const short = them.teamtemplate && them.teamtemplate.shortname ? strip(them.teamtemplate.shortname) : "";
  const m = {
    id: `${game}-${rec.match2id || rec.pagename + "-" + start}`,
    game, event: strip(rec.tournament || rec.tickername || rec.parent || rec.pagename), stage,
    bo: num(rec.bestof), opp: strip(them.name) || "TBD", tl, op, status,
    date: new Date(start).toISOString().slice(0, 10), start: new Date(start).toISOString()
  };
  if (short && short.length <= 5) m.oppTag = short;
  if (games.length) m.games = games;
  if (status === "live") m.now = `Game ${games.filter(g => g.w).length + 1}`;
  if (finished && tl > op && /grand ?finals?$|^finals?$/i.test(stage)) m.title = true;
  if (rec.pagename && rec.wiki) m.url = `https://liquipedia.net/${rec.wiki}/${encodeURI(String(rec.pagename))}`;
  if (game === "other") m.gameName = strip(rec.wiki);
  // Stream and VOD links Liquipedia already knows about.
  const st = rec.stream && typeof rec.stream === "object" ? rec.stream : {};
  const twitch = String(st.twitch || st.twitch2 || "").split(/[\s,]/)[0];
  if (twitch) m.stream = `https://www.twitch.tv/${encodeURIComponent(twitch)}`;
  else if (https(st.youtube)) m.stream = https(st.youtube);
  const mv = https(rec.vod) || https(rec.extradata && rec.extradata.vod);
  if (mv) m.vod = { url: mv, label: "VOD linked on Liquipedia" };
  m.lookAt = [
    ...(twitch ? [{ label: `${twitch} on Twitch (VODs)`, url: `https://www.twitch.tv/${encodeURIComponent(twitch)}/videos` }] : []),
    ...(m.url ? [{ label: "Liquipedia match page", url: m.url }] : []),
    { label: "YouTube search", url: ytSearch(`Team Liquid vs ${m.opp} ${m.event}`) }
  ].slice(0, 3);
  return m;
}

/* ---------- feed from the hourly Claude check (a link-shared Google Sheet, column A) ---------- */
async function loadSheetFeed() {
  const url = process.env.CLAUDE_FEED_URL; if (!url) return null;
  try {
    const r = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + NOW, { headers: { "User-Agent": UA }, redirect: "follow" });
    if (!r.ok) { console.warn(`Claude sheet feed: HTTP ${r.status}.`); return null; }
    const text = (await r.text()).replace(/^\uFEFF/, "");
    let f;
    try { f = JSON.parse(text.trim()); }
    catch (e) {
      // TSV: the feed sits in column A, split over A1, A2, ... when it is long; it ends at the first empty cell.
      const parts = [];
      for (const line of text.split(/\r?\n/)) { const a = line.split("\t")[0]; if (!a) break; parts.push(a); }
      f = JSON.parse(parts.join(""));
    }
    if (!f || !Array.isArray(f.recent) || !f.recent.length) { console.warn(`Claude sheet feed (updated ${f && f.updatedAt}) has no results, ignored.`); return null; }
    console.log(`Claude sheet feed read (updated ${f.updatedAt}).`);
    return f;
  } catch (e) { console.warn("Claude sheet feed unreadable:", e.message); return null; }
}

/* ---------- previous feed ---------- */
async function loadPrev() {
  const empty = { v: 1, updatedAt: null, live: [], upcoming: [], recent: [] };
  if (args.prev) { try { const f = JSON.parse(await readFile(args.prev, "utf8")); if (f.ytQuota && f.ytQuota.day === today()) quota.units = num(f.ytQuota.units); return f; } catch (e) { return empty; } }
  let pub = null, local = null;
  try {
    if (process.env.PREV_FEED_URL) {
      // Two tries: if this copy can't be read the run falls back to the older copy committed in the repo.
      const get = () => fetch(process.env.PREV_FEED_URL + (process.env.PREV_FEED_URL.includes("?") ? "&" : "?") + "t=" + NOW, { headers: { "User-Agent": UA } });
      let r; try { r = await get(); } catch (e) { console.warn("Published feed: first try failed:", e.message); r = await get(); }
      if (r.ok) pub = await r.json(); else console.warn(`No published feed yet (HTTP ${r.status}).`);
    }
  } catch (e) { console.warn("Could not load the published feed:", e.message); }
  try { local = JSON.parse(await readFile(OUT, "utf8")); } catch (e) { /* no repo copy */ }
  const sheet = await loadSheetFeed();
  const t = f => (f && Date.parse(f.updatedAt)) || 0;
  // The newest copy wins: until Liquipedia is connected, the hourly Claude check writes fresher scores to the sheet (or the repo).
  const named = [["published", pub], ["repo copy", local], ["Claude sheet", sheet]].filter(x => x[1]);
  if (!named.length) return empty;
  let [label, best] = named[0];
  for (const [l, f] of named) if (t(f) > t(best)) { label = l; best = f; }
  // Keep video links and YouTube search counts from the other copies, so the daily quota isn't spent twice.
  for (const [, other] of named) {
    if (other === best) continue;
    const om = new Map([...(other.recent || []), ...(other.live || [])].filter(m => m && m.id).map(m => [m.id, m]));
    for (const m of best.recent || []) {
      const o = om.get(m.id); if (!o) continue;
      for (const k of ["highlights", "vod"]) if (!m[k] && o[k]) m[k] = o[k];
      if ((o.mediaTries || 0) > (m.mediaTries || 0)) { m.mediaTries = o.mediaTries; m.mediaAt = o.mediaAt; }
    }
  }
  // The sheet copy written by Claude has no uploads or quota record; take them from whichever copy has them.
  for (const [, other] of named) {
    if (other === best) continue;
    if ((!Array.isArray(best.uploads) || !best.uploads.length) && Array.isArray(other.uploads) && other.uploads.length) { best.uploads = other.uploads; best.uploadsAt = other.uploadsAt; }
    if (!best.board && other.board) best.board = other.board;
    if (!best.ytChannelIds && other.ytChannelIds) best.ytChannelIds = other.ytChannelIds;
    if (!best.ytChecked && other.ytChecked) best.ytChecked = other.ytChecked;
  }
  for (const [, f] of named) if (f.ytQuota && f.ytQuota.day === today()) quota.units = Math.max(quota.units, num(f.ytQuota.units));
  console.log(`Starting from the ${label} feed (updated ${best.updatedAt || "never"}).${quota.units ? ` YouTube units used today: ${quota.units}.` : ""}`);
  return best;
}

/* ---------- Slack ---------- */
function alertsFor(prev, next) {
  const before = new Map([...(prev.live || []), ...(prev.recent || []), ...(prev.upcoming || [])].map(m => [m.id, m]));
  const out = [];
  for (const m of [...next.live, ...next.recent]) {
    const p = before.get(m.id);
    const g = GAME_NAMES[m.game] || m.gameName || "esports";
    if (m.status === "live" && (!p || p.status !== "live") && /final|playoff|semi|quarter|decider/i.test(m.stage || "")) {
      out.push(`:red_circle: Team Liquid are live: ${g} vs ${m.opp}, ${m.event}${m.stage ? " · " + m.stage : ""}.`);
    }
    if (m.status === "final" && m.tl > m.op && (!p || p.status !== "final") && NOW - tsOf(m) < 2 * 864e5) {
      out.push(m.title
        ? `:trophy: Team Liquid win ${m.event}! ${m.tl}–${m.op} over ${m.opp} (${g}).`
        : `:white_check_mark: Team Liquid beat ${m.opp} ${m.tl}–${m.op} (${g}, ${m.event}${m.stage ? " · " + m.stage : ""}).`);
    }
  }
  return out;
}
async function postSlack(lines) {
  if (!SLACK || !lines.length) return;
  const text = lines.join("\n") + (WIDGET_URL ? `\n<${WIDGET_URL}|Open the scoreboard>` : "");
  const r = await fetch(SLACK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
  if (!r.ok) console.warn(`Slack post failed: HTTP ${r.status}`);
}

/* ---------- what the TV corner may play ----------
   The corner of the office TVs plays "highlights" on its own. A live stream, or the recording of one, is not a highlight:
   it is delivered differently and made the TVs' browser freeze (Dec 2026). Every YouTube highlight link is checked once
   (1 quota unit per 50 videos); a live stream, a stream recording or anything over 90 minutes moves to the full-VOD slot. */
const HL_MAX_SECS = 90 * 60;
function ytIdOf(u) { const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(String(u || "")); return m ? m[1] : null; }
async function checkHighlights(recent, prev) {
  const cache = prev.ytChecked && typeof prev.ytChecked === "object" ? prev.ytChecked : {};
  const want = [...new Set(recent.map(m => m.highlights && ytIdOf(m.highlights.url)).filter(Boolean))];
  const ask = want.filter(id => !cache[id] || (cache[id].live === "now" && NOW - Date.parse(cache[id].at || 0) > 36e5));
  if (ask.length && YT_KEY && ytCan(1)) {
    try {
      ytSpend(1);
      const u = new URL("https://www.googleapis.com/youtube/v3/videos");
      u.search = new URLSearchParams({ part: "snippet,contentDetails,liveStreamingDetails", id: ask.slice(0, 50).join(","), key: YT_KEY });
      const r = await fetch(u, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`videos HTTP ${r.status}`);
      const got = new Set();
      for (const x of (await r.json()).items || []) {
        got.add(x.id);
        const lbc = x.snippet && x.snippet.liveBroadcastContent;
        cache[x.id] = { at: new Date(NOW).toISOString(), secs: isoSecs(x.contentDetails && x.contentDetails.duration),
          live: lbc === "live" || lbc === "upcoming" ? "now" : x.liveStreamingDetails ? "replay" : "" };
      }
      for (const id of ask.slice(0, 50)) if (!got.has(id)) cache[id] = { at: new Date(NOW).toISOString(), secs: 0, live: "", gone: true };
    } catch (e) { console.warn("Highlight check skipped:", e.message); }
  }
  let moved = 0;
  for (const m of recent) {
    const id = m.highlights && ytIdOf(m.highlights.url), c = id && cache[id];
    if (!c) continue;
    if (c.gone) { m.highlights = null; moved++; continue; }
    if (c.live || c.secs > HL_MAX_SECS) {
      const what = c.live === "now" ? "Live stream" : c.live ? "Stream recording" : "Long video";
      if (!m.vod) m.vod = { url: m.highlights.url, label: `${what}${c.secs ? ", " + Math.round(c.secs / 60) + " min" : ""} · ${String(m.highlights.label || "YouTube").slice(0, 80)}` };
      m.highlights = null; moved++;
    }
  }
  if (moved) console.log(`Highlights: ${moved} link(s) were a live stream, stream recording or over 90 min; moved to full VOD so the TVs don't auto-play them.`);
  // keep the cache small: only videos still in the feed
  const keepIds = new Set(want); for (const id of Object.keys(cache)) if (!keepIds.has(id) && NOW - Date.parse(cache[id].at || 0) > 7 * 864e5) delete cache[id];
  prev.ytChecked = cache;
}

/* ---------- YouTube highlights and full-match videos ---------- */
async function yt(q, after) {
  if (!ytCan(100)) throw new Error(`daily YouTube budget reached (${quota.units} of ${YT_DAILY_CAP} units used today)`);
  ytSpend(100);
  const u = new URL("https://www.googleapis.com/youtube/v3/search");
  u.search = new URLSearchParams({ part: "snippet", type: "video", videoEmbeddable: "true", maxResults: "8", q, key: YT_KEY, publishedAfter: after, order: "relevance" });
  const r = await fetch(u);
  if (!r.ok) { let why = ""; try { why = ((await r.json()).error || {}).message || ""; } catch (e) {} if (r.status === 403 && /quota/i.test(why)) quota.units = YT_DAILY_CAP; throw new Error(`YouTube HTTP ${r.status} ${why}`.trim()); }
  return ((await r.json()).items || []).map(i => ({ url: `https://www.youtube.com/watch?v=${i.id.videoId}`, title: i.snippet.title || "", channel: i.snippet.channelTitle || "" }));
}
function pickVideo(items, m, kind) {
  const opp = String(m.opp || "").toLowerCase().split(/\s+/).filter(w => w.length > 1 && !/^(team|esports|gaming)$/.test(w));
  const ok = v => {
    const t = v.title.toLowerCase();
    const teams = /liquid|\btl\b|tlaw/.test(t) && (!opp.length || opp.some(w => t.includes(w)) || t.includes(String(m.oppTag || "").toLowerCase()));
    if (!teams) return false;
    return kind === "highlights" ? /highlight/.test(t) : /full|vod|game \d|bo\d|grand final|series/.test(t) && !/highlight|short/.test(t);
  };
  const v = items.find(ok);
  return v ? { url: v.url, label: `${v.channel} on YouTube` } : null;
}
async function addMedia(recent) {
  if (!YT_KEY) return;
  let budget = 6; // each search uses 100 of YouTube's 10,000 daily quota units
  for (const m of recent) {
    if (budget <= 0) break;
    if (m.highlights && m.vod) continue;
    const age = NOW - tsOf(m);
    const tries = m.mediaTries || 0;
    if (age > 3 * 864e5 || tries >= 4 || (m.mediaAt && NOW - Date.parse(m.mediaAt) < 60 * 6e4)) continue;
    const after = new Date(tsOf(m) - 864e5).toISOString();
    const base = `Team Liquid vs ${m.opp} ${m.event}`;
    try {
      if (!m.highlights) { budget--; m.highlights = pickVideo(await yt(`${base} highlights`, after), m, "highlights"); }
      if (!m.vod && budget > 0) { budget--; m.vod = pickVideo(await yt(`${base} full match`, after), m, "vod"); }
    } catch (e) { console.warn("YouTube search failed:", e.message); budget = 0; if (!ytCan(100)) break; /* out of quota: don't count a try */ }
    m.mediaTries = tries + 1; m.mediaAt = new Date(NOW).toISOString();
  }
}

/* ---------- newest Team Liquid uploads, for the office TVs' corner video (2 quota units a run) ---------- */
function isoSecs(d) { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || ""); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; }
const UP_MAX_AGE = (Number(process.env.TL_YT_MAX_AGE_DAYS) || 7) * 864e5;
const upFresh = u => u && u.at && NOW - Date.parse(u.at) <= UP_MAX_AGE;
async function channelIds(prev) {
  // @handles need one lookup each (1 quota unit); the answers are kept in the feed for a week
  const cache = prev.ytChannelIds && typeof prev.ytChannelIds === "object" && NOW - Date.parse(prev.ytChannelIds.at || 0) < 7 * 864e5 ? prev.ytChannelIds : { at: new Date(NOW).toISOString(), map: {} };
  const out = [];
  for (const c of YT_CHANNELS) {
    if (c[0] !== "@") { out.push(c); continue; }
    if (cache.map[c]) { out.push(cache.map[c]); continue; }
    if (!ytCan(1)) break; ytSpend(1);
    const u = new URL("https://www.googleapis.com/youtube/v3/channels");
    u.search = new URLSearchParams({ part: "id", forHandle: c, key: YT_KEY });
    try { const r = await fetch(u); const j = r.ok ? await r.json() : {}; const id = j.items && j.items[0] && j.items[0].id;
      if (id) { cache.map[c] = id; out.push(id); } else console.warn(`YouTube channel ${c} not found.`); } catch (e) { console.warn(`YouTube channel ${c}:`, e.message); }
  }
  prev.ytChannelIds = cache;
  return out;
}
async function ytUploads(prev) {
  // Only genuinely new videos: anything older than a week drops off, even from a cached list.
  const keep = (Array.isArray(prev.uploads) ? prev.uploads : []).filter(upFresh);
  if (!YT_KEY || !YT_CHANNELS.length) return keep;
  if (prev.uploadsAt && NOW - Date.parse(prev.uploadsAt) < 30 * 6e4) return keep;
  try {
    const chans = await channelIds(prev);
    if (!chans.length || !ytCan(chans.length + 1)) return keep;
    ytSpend(chans.length + 1);
    const ids = [];
    for (const ch of chans) {
      const u = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      u.search = new URLSearchParams({ part: "contentDetails", playlistId: "UU" + ch.slice(2), maxResults: "20", key: YT_KEY });
      try {
        const r = await fetch(u); if (!r.ok) { console.warn(`Uploads for ${ch}: HTTP ${r.status}`); continue; }
        // the playlist gives each video's publish time, so old ones are dropped before the details lookup
        for (const it of (await r.json()).items || []) {
          const c = it.contentDetails || {};
          if (c.videoId && c.videoPublishedAt && NOW - Date.parse(c.videoPublishedAt) <= UP_MAX_AGE) ids.push(c.videoId);
        }
      } catch (e) { console.warn(`Uploads for ${ch}:`, e.message); }
    }
    if (!ids.length) { prev.uploadsAt = new Date(NOW).toISOString(); console.log(`YouTube uploads: nothing new in the last ${Math.round(UP_MAX_AGE / 864e5)} days across ${chans.length} channels.`); return []; }
    const v = new URL("https://www.googleapis.com/youtube/v3/videos");
    v.search = new URLSearchParams({ part: "snippet,status,contentDetails,player,liveStreamingDetails", maxHeight: "360", id: ids.slice(0, 50).join(","), key: YT_KEY });
    const r = await fetch(v); if (!r.ok) throw new Error(`videos HTTP ${r.status}`);
    // Only videos that may play inside another site, aren't live, and aren't Shorts or other vertical clips
    // (they look odd in a 16:9 corner).
    const per = {};
    const out = ((await r.json()).items || []).filter(x => {
      const pl = x.player || {}, vertical = pl.embedHeight && pl.embedWidth && Number(pl.embedHeight) > Number(pl.embedWidth);
      return x.status && x.status.embeddable && x.status.privacyStatus === "public" && x.snippet && x.snippet.liveBroadcastContent === "none" && !x.liveStreamingDetails &&
        isoSecs(x.contentDetails && x.contentDetails.duration) >= 75 && !vertical && !/#shorts?\b/i.test(x.snippet.title || "") &&
        NOW - Date.parse(x.snippet.publishedAt) <= UP_MAX_AGE;
    })
      .map(x => ({ id: x.id, title: strip(x.snippet.title).slice(0, 140), at: x.snippet.publishedAt, channel: strip(x.snippet.channelTitle).slice(0, 40) }))
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .filter(u => (per[u.channel] = (per[u.channel] || 0) + 1) <= 2)   // no single channel takes over the corner
      .slice(0, 8);
    console.log(`YouTube uploads: ${out.length} new across ${chans.length} channels${out.length ? " (" + [...new Set(out.map(u => u.channel))].join(", ") + ")" : ""}.`);
    prev.uploadsAt = new Date(NOW).toISOString();
    return out;
  } catch (e) { console.warn("YouTube uploads skipped:", e.message); return keep; }
}
// Extra things for the office TVs that the hourly Claude check writes (e.g. the next big event); passed through as they are.
function boardOf(prev) {
  const b = prev && prev.board && typeof prev.board === "object" ? prev.board : null;
  if (!b) return undefined;
  const s = JSON.stringify(b);
  return s.length < 20000 ? JSON.parse(s) : undefined;
}

/* ---------- Liquipedia calendar export (upcoming matches, player games too) ---------- */
const ICS_GAMES = { dota: "dota2", dota2: "dota2", cs: "cs2", cs2: "cs2", csgo: "cs2", lol: "lol", val: "val", valorant: "val", r6: "r6", r6s: "r6", mlbb: "mlbb", rl: "rl", ow: "ow", apex: "apex", hok: "hok", sc2: "sc2", chess: "chess" };
async function icsUpcoming() {
  if (!ICS_URL) return [];
  const r = await fetch(ICS_URL, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`Calendar HTTP ${r.status}`);
  const text = (await r.text()).replace(/\r?\n[ \t]/g, "");
  const out = [];
  for (const block of text.split("BEGIN:VEVENT").slice(1)) {
    const get = k => { const mm = block.match(new RegExp(`^${k}(?:;[^:\\n]*)?:(.*)$`, "m")); return mm ? mm[1].trim().replace(/\\n/g, "\n").replace(/\\([,;])/g, "$1") : ""; };
    const ds = get("DTSTART").match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/);
    if (!ds) continue;
    const start = Date.UTC(+ds[1], ds[2] - 1, +ds[3], +ds[4], +ds[5], +ds[6]);
    if (start < NOW || start - NOW > 7 * 864e5) continue;
    const sm = get("SUMMARY").replace(/![a-z0-9]+!x/gi, "").match(/^\[([^\]]+)\]\s*(.*?)\s+vs\.?\s*(.*?)(?:\s*@\s+(.*))?$/i);
    if (!sm) continue;
    const game = ICS_GAMES[sm[1].toLowerCase().replace(/\s/g, "")] || "other";
    const me = sm[2].trim(), opp = sm[3].trim() || "TBD", where = (sm[4] || "").trim();
    const desc = get("DESCRIPTION");
    const lp = (desc.match(/https:\/\/liquipedia\.net\/\S+/) || [])[0];
    const stream = (desc.match(/https:\/\/(?:www\.)?(?:twitch\.tv|youtube\.com|kick\.com)\/\S+/) || [])[0];
    const m = { id: `${game}-cal-${start}-${opp.toLowerCase().replace(/[^a-z0-9]+/g, "")}`, game, event: where || "TBD", stage: "", opp: strip(opp) || "TBD",
      tl: 0, op: 0, status: "upcoming", date: new Date(start).toISOString().slice(0, 10), start: new Date(start).toISOString() };
    if (!/^(tl|team liquid)$/i.test(me)) m.tlName = strip(me);
    if (game === "other") m.gameName = sm[1];
    if (lp) m.url = lp.replace(/[).,]+$/, "");
    if (stream) m.stream = stream.replace(/[).,]+$/, "");
    out.push(m);
  }
  return out;
}

/* ---------- main ---------- */
const prev = await loadPrev();
let recs;
if (!args.fixture && !API_KEY) {
  // No Liquipedia key yet: keep the scores already in the feed (the hourly Claude check refreshes them),
  // but still pick up calendar games and look for YouTube highlights and VODs.
  console.log("No LIQUIPEDIA_API_KEY: keeping scores from the latest feed, checking the calendar and YouTube only.");
  if (!prev.updatedAt && !(prev.recent || []).length) {
    // Nothing could be read (network trouble). Don't publish an empty feed stamped "just now": it would blank the
    // site and then outrank the real copies on the next run. Leave the committed feed.json as it is.
    console.error("No copy of the feed could be read; leaving feed.json unchanged this run.");
    process.exit(0);
  }
  let cal = [];
  try { cal = await icsUpcoming(); } catch (e) { console.warn("Calendar skipped:", e.message); }
  const keep = (prev.upcoming || []).filter(m => m && m.id && tsOf(m) > NOW - 6 * 36e5);
  const upcoming = [...keep, ...cal.filter(c => !keep.some(m => Math.abs(tsOf(m) - tsOf(c)) < 3 * 36e5))].sort((a, b) => tsOf(a) - tsOf(b)).slice(0, MAX_UPCOMING);
  const recent = (prev.recent || []).filter(m => m && m.id).slice(0, MAX_RECENT);
  const sig = () => JSON.stringify(recent.map(m => [m.highlights, m.vod]));
  const before = sig();
  await addMedia(recent);
  await checkHighlights(recent, prev);
  if (sig() !== before) console.log("YouTube: found new highlight or VOD links.");
  const uploads = await ytUploads(prev);
  // A "live" entry that is over 10 hours old means the hourly check stopped before closing it; don't show it as live forever.
  const live = (prev.live || []).filter(m => m && m.id && !(tsOf(m) && NOW - tsOf(m) > LIVE_WINDOW_H * 36e5));
  const next = { v: 1, updatedAt: prev.updatedAt, live, upcoming, recent, uploads, uploadsAt: prev.uploadsAt, ytChannelIds: prev.ytChannelIds, ytChecked: prev.ytChecked, board: boardOf(prev), ytQuota: quota };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(next) + "\n");
  console.log(`Feed: ${next.live.length} live, ${upcoming.length} upcoming, ${recent.length} recent (no Liquipedia key). YouTube units today: ${quota.units}/${YT_DAILY_CAP}.`);
  process.exit(0);
}
try {
  if (args.fixture) {
    const j = JSON.parse(await readFile(args.fixture, "utf8"));
    recs = Array.isArray(j) ? j : j.result || [];
  } else {
    recs = await lpdb();
  }
} catch (e) {
  // Keep serving the last good feed; its old updatedAt makes the widget show it is stale.
  console.error("Update skipped:", e.message);
  if (prev.updatedAt || (prev.recent || []).length) {
    await mkdir(dirname(OUT), { recursive: true });
    await writeFile(OUT, JSON.stringify(prev, null, 2) + "\n");
  }
  process.exit(0);
}

const byId = new Map();
for (const m of recs.map(toMatch).filter(Boolean)) if (!byId.has(m.id)) byId.set(m.id, m);
const fresh = [...byId.values()];
const live = fresh.filter(m => m.status === "live").sort((a, b) => tsOf(b) - tsOf(a)).slice(0, 4);
let cal = [];
try { cal = await icsUpcoming(); } catch (e) { console.warn("Calendar skipped:", e.message); }
const lpdbUp = fresh.filter(m => m.status === "upcoming" && tsOf(m) - NOW < 7 * 864e5);
const dupe = c => lpdbUp.some(m => Math.abs(tsOf(m) - tsOf(c)) < 3 * 36e5 && m.opp.toLowerCase().includes(c.opp.toLowerCase().split(" ")[0]));
const upcoming = [...lpdbUp, ...cal.filter(c => !dupe(c))].sort((a, b) => tsOf(a) - tsOf(b)).slice(0, MAX_UPCOMING);
const notFinal = new Set([...live, ...upcoming].map(m => m.id));
const recentMap = new Map((prev.recent || []).filter(m => m && m.id && !notFinal.has(m.id)).map(m => [m.id, m]));
for (const m of fresh.filter(m => m.status === "final")) {
  const old = recentMap.get(m.id) || {};
  // Keep video links found on earlier runs unless Liquipedia now has its own.
  recentMap.set(m.id, { ...old, ...m, vod: m.vod || old.vod || null, highlights: old.highlights || null, mediaTries: old.mediaTries, mediaAt: old.mediaAt });
}
const recent = [...recentMap.values()].sort((a, b) => tsOf(b) - tsOf(a)).slice(0, MAX_RECENT);
await addMedia(recent);
await checkHighlights(recent, prev);

const uploads = await ytUploads(prev);
const next = { v: 1, updatedAt: new Date(NOW).toISOString(), live, upcoming, recent, uploads, uploadsAt: prev.uploadsAt, ytChannelIds: prev.ytChannelIds, ytChecked: prev.ytChecked, board: boardOf(prev), ytQuota: quota };
await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(next) + "\n");

const lines = alertsFor(prev, next);
console.log(`Feed: ${live.length} live, ${upcoming.length} upcoming, ${recent.length} recent from ${recs.length} Liquipedia records.`);
if (lines.length) console.log("Alerts:\n" + lines.join("\n"));
await postSlack(lines);
