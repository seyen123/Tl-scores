// Team Liquid scores — home screen and lock screen widget for iPhone (runs in the free Scriptable app).
// Small: current or latest match. Medium: plus the last 3 results. Large: plus the last 6.
// Lock screen: score line. Sends a notification when Team Liquid win a series or go live.
// icon-color: deep-blue; icon-glyph: horse-head;

const FEED_URL = "__FEED_URL__";
const PAGE_URL = FEED_URL.replace(/feed\.json.*$/, "");
const CREST = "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";

const C = {
  bg: new Color("#091623"), bg2: new Color("#12304d"), ink: new Color("#eef3f8"), mute: new Color("#95a9be"),
  dim: new Color("#5b7390"), gold: new Color("#cdb553"), gold2: new Color("#ead98e"), red: new Color("#ff5357"),
  loss: new Color("#20364d"), navyText: new Color("#0b1520")
};
const GAMES = { dota2: "Dota 2", cs2: "CS2", lol: "LoL", val: "VALORANT", r6: "R6", mlbb: "MLBB", rl: "Rocket League", ow: "Overwatch", apex: "Apex", hok: "HoK", sc2: "SC2", chess: "Chess" };
// Each game gets its own colour field so the game is obvious at a glance: [accent, background]
const THEME = {
  dota2: ["#ff5b45", "#5a1a12"], cs2: ["#f5a623", "#4d3209"], lol: ["#1fd1c9", "#0c4448"], val: ["#ff4f6a", "#5a1424"],
  r6: ["#5b9dff", "#14315e"], mlbb: ["#8f7bff", "#2d2263"], rl: ["#2fa8ff", "#0f3a61"], ow: ["#ff9c1a", "#4f3007"],
  apex: ["#ff4a3d", "#561611"], hok: ["#e5b83a", "#4a3a0e"], sc2: ["#4fb6ff", "#0f3256"], chess: ["#d9e1e8", "#2c3a48"]
};
const theme = m => THEME[m && m.game] || ["#cdb553", "#12304d"];
const okUrl = u => typeof u === "string" && /^https:\/\//.test(u);
const cond = (size, w) => { try { return new Font(w === "heavy" ? "AvenirNextCondensed-Heavy" : "AvenirNextCondensed-Bold", size); } catch (e) { return Font.heavySystemFont(size); } };

const fm = FileManager.local();
const dir = fm.joinPath(fm.documentsDirectory(), "tl-scores");
if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
const cachePath = fm.joinPath(dir, "feed.json"), seenPath = fm.joinPath(dir, "seen.json");
const readJSON = p => { try { return fm.fileExists(p) ? JSON.parse(fm.readString(p)) : null; } catch (e) { return null; } };

/* ---------- data ---------- */
async function getFeed() {
  try {
    const r = new Request(FEED_URL + (FEED_URL.includes("?") ? "&" : "?") + "t=" + Date.now());
    r.timeoutInterval = 15;
    const j = await r.loadJSON();
    if (!j || !Array.isArray(j.recent)) throw new Error("bad feed");
    fm.writeString(cachePath, JSON.stringify(j));
    return { feed: j, offline: false };
  } catch (e) {
    return { feed: readJSON(cachePath) || { live: [], upcoming: [], recent: [] }, offline: true };
  }
}
const kind = m => m.status === "live" ? "live" : m.status === "upcoming" ? "up" : m.tl > m.op ? "win" : m.tl < m.op ? "loss" : "draw";
const tag = m => (m.oppTag || String(m.opp || "?").split(/\s+/).filter(w => !/^(team|esports|gaming|club|the)$/i.test(w)).map(w => w[0]).join("") || "?").slice(0, 4).toUpperCase();
const gname = m => GAMES[m.game] || m.gameName || "Esports";
function when(m) {
  if (m.start) { const d = new Date(m.start); if (!isNaN(d)) return d; }
  if (m.date) { const [y, mo, d] = String(m.date).split("-").map(Number); if (y) return new Date(y, mo - 1, d, 12); }
  return null;
}
function dayLabel(d) {
  if (!d) return "";
  const n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()), b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const x = Math.round((a - b) / 864e5);
  if (x === 0) return "Today"; if (x === 1) return "Yesterday"; if (x === -1) return "Tomorrow";
  const f = new DateFormatter(); f.dateFormat = x > 1 && x < 7 ? "EEE" : "MMM d"; return f.string(d);
}
function verdict(m) {
  const k = kind(m);
  return k === "live" ? "LIVE" : k === "up" ? "NEXT" : k === "win" ? (m.title ? "CHAMPS" : "WIN") : k === "loss" ? "LOSS" : "DRAW";
}

/* ---------- alerts ---------- */
async function alerts(feed) {
  const seen = readJSON(seenPath), first = !seen, prev = seen || {}, next = {}, out = [];
  for (const m of [...(feed.live || []), ...(feed.recent || [])]) {
    const key = `${m.status}|${m.tl}|${m.op}`; next[m.id] = key;
    const p = prev[m.id];
    if (first || p === key) continue;
    const ps = p ? p.split("|")[0] : "";
    const d = when(m), fresh = d && Date.now() - d.getTime() < 3 * 864e5;
    if (m.status === "live" && ps !== "live") out.push({ t: "Team Liquid are live", b: `${gname(m)} vs ${m.opp} · ${m.event || ""}`, m });
    if (m.status === "final" && ps !== "final" && fresh && m.tl > m.op)
      out.push({ t: m.title ? "Champions!" : "Team Liquid win!", b: m.title ? `${m.event}: ${m.tl}–${m.op} over ${m.opp} (${gname(m)})` : `${m.tl}–${m.op} vs ${m.opp} · ${gname(m)}, ${m.event || ""}`, m });
  }
  fm.writeString(seenPath, JSON.stringify(Object.assign({}, prev, next)));
  for (const a of out.slice(0, 3)) {
    try { const n = new Notification(); n.title = a.t; n.body = a.b; n.openURL = PAGE_URL; n.threadIdentifier = "tl-scores"; await n.schedule(); } catch (e) {}
  }
}

/* ---------- drawing ---------- */
function text(stack, s, font, color, lines = 1) {
  const t = stack.addText(String(s)); t.font = font; t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = 0.6; return t;
}
function chip(stack, m) {
  const k = kind(m), c = stack.addStack();
  c.setPadding(2, 6, 2, 6); c.cornerRadius = 6;
  c.backgroundColor = k === "live" ? C.red : k === "win" ? C.gold : C.loss;
  text(c, verdict(m), Font.heavySystemFont(10), k === "win" ? C.navyText : k === "live" ? Color.white() : C.ink);
}
function hero(stack, m, big) {
  const top = stack.addStack(); top.centerAlignContent();
  const img = top.addImage(Image.fromData(Data.fromBase64String(CREST))); img.imageSize = new Size(big ? 22 : 18, big ? 25 : 20);
  top.addSpacer(6);
  const gp = top.addStack(); gp.setPadding(2, 7, 2, 7); gp.cornerRadius = 7; gp.backgroundColor = new Color(theme(m)[0]);
  text(gp, gname(m).toUpperCase(), Font.heavySystemFont(big ? 11 : 10), new Color("#0b1520"));
  top.addSpacer();
  chip(top, m);
  stack.addSpacer(big ? 8 : 4);
  const k = kind(m);
  const row = stack.addStack(); row.centerAlignContent();
  if (k === "up") text(row, "vs", cond(big ? 40 : 34, "heavy"), C.mute);
  else {
    text(row, m.tl, cond(big ? 52 : 42, "heavy"), k === "win" || (k === "live" && m.tl > m.op) ? Color.white() : C.dim);
    text(row, " – ", cond(big ? 34 : 28), C.dim);
    text(row, m.op, cond(big ? 52 : 42, "heavy"), k === "loss" || (k === "live" && m.op > m.tl) ? Color.white() : C.dim);
  }
  row.addSpacer();
  text(stack, `${m.tlName ? m.tlName + " " : ""}vs ${m.opp || "TBD"}`, Font.boldSystemFont(big ? 16 : 14), C.ink);
  stack.addSpacer(2);
  text(stack, [m.event, m.stage].filter(Boolean).join(" · "), Font.mediumSystemFont(11), C.mute, big ? 1 : 2);
  stack.addSpacer(2);
  const d = when(m);
  const sub = k === "live" ? (m.now || "Live now") : k === "up" && d ? `${dayLabel(d)}${m.start ? " " + timeStr(d) : ""}` : dayLabel(d);
  text(stack, sub, Font.mediumSystemFont(10), k === "live" ? C.red : k === "win" && m.title ? C.gold2 : C.mute);
}
function timeStr(d) { const f = new DateFormatter(); f.useNoDateStyle(); f.useShortTimeStyle(); return f.string(d); }
function rowLine(stack, m) {
  const r = stack.addStack(); r.centerAlignContent();
  const k = kind(m);
  const p = r.addStack(); p.size = new Size(44, 18); p.cornerRadius = 5; p.centerAlignContent();
  p.backgroundColor = k === "win" ? C.gold : k === "live" ? C.red : C.loss;
  text(p, `${k === "win" ? "W" : k === "loss" ? "L" : k === "live" ? "•" : "D"} ${m.tl}–${m.op}`, cond(13), k === "win" ? C.navyText : Color.white());
  r.addSpacer(8);
  const col = r.addStack(); col.layoutVertically();
  text(col, `vs ${m.opp}`, Font.semiboldSystemFont(12), C.ink);
  const sub = col.addStack(); sub.centerAlignContent();
  text(sub, gname(m), Font.boldSystemFont(10), new Color(theme(m)[0]));
  text(sub, ` · ${m.event || ""}`, Font.systemFont(10), C.mute);
  r.addSpacer();
  text(r, dayLabel(when(m)), Font.mediumSystemFont(10), C.mute);
}
function empty(w, msg) {
  const s = w.addStack(); s.layoutVertically();
  const img = s.addImage(Image.fromData(Data.fromBase64String(CREST))); img.imageSize = new Size(26, 30);
  s.addSpacer(8); text(s, "Team Liquid", cond(18, "heavy"), C.ink); text(s, msg, Font.mediumSystemFont(11), C.mute, 3);
}

function build(feed, offline, family) {
  const live = feed.live || [], recent = feed.recent || [], up = feed.upcoming || [];
  const focus = live[0] || recent[0] || up[0];
  const w = new ListWidget();
  w.url = PAGE_URL;
  w.refreshAfterDate = new Date(Date.now() + (live.length ? 5 : 15) * 60000);

  if (family === "accessoryInline") {
    w.addText(focus ? `TL ${focus.tl}–${focus.op} ${tag(focus)} · ${verdict(focus)}` : "Team Liquid");
    return w;
  }
  if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
    const a = s.addText(focus ? `${focus.tl}–${focus.op}` : "TL"); a.font = cond(17, "heavy"); a.centerAlignText();
    const b = s.addText(focus ? verdict(focus) : ""); b.font = Font.heavySystemFont(8); b.centerAlignText();
    return w;
  }
  if (family === "accessoryRectangular") {
    if (!focus) { w.addText("Team Liquid"); return w; }
    const a = w.addText(`TL ${focus.tl}–${focus.op} ${tag(focus)}`); a.font = cond(20, "heavy");
    const b = w.addText(`${verdict(focus)} · ${gname(focus)}`); b.font = Font.semiboldSystemFont(12);
    const c = w.addText(focus.event || ""); c.font = Font.systemFont(11); c.lineLimit = 1;
    return w;
  }

  const g = new LinearGradient(); g.colors = [new Color(theme(focus)[1]), C.bg]; g.locations = [0, 1]; g.startPoint = new Point(1, 0); g.endPoint = new Point(0, 1.1);
  w.backgroundGradient = g;
  w.setPadding(14, 14, 12, 14);
  if (!focus) { empty(w, offline ? "Can't reach the score feed yet." : "No matches yet."); return w; }

  const others = [...live.slice(1), ...recent.filter(m => m !== focus)];
  if (family === "small") {
    hero(w, focus, false);
  } else if (family === "medium") {
    const h = w.addStack(); h.layoutHorizontally();
    const left = h.addStack(); left.layoutVertically(); left.size = new Size(130, 0);
    hero(left, focus, false);
    h.addSpacer(12);
    const right = h.addStack(); right.layoutVertically();
    text(right, live.length ? "Live now" : "Recent", Font.boldSystemFont(12), C.mute); right.addSpacer(6);
    others.slice(0, 3).forEach((m, i) => { if (i) right.addSpacer(7); rowLine(right, m); });
    right.addSpacer();
  } else {
    hero(w, focus, true);
    if (kind(focus) !== "up") {
      w.addSpacer(8);
      const links = w.addStack(); links.centerAlignContent();
      const link = (obj, label, none) => {
        const s = links.addStack(); s.setPadding(5, 9, 5, 9); s.cornerRadius = 8;
        if (obj && okUrl(obj.url)) { s.backgroundColor = new Color("#ffffff", 0.12); s.url = obj.url; text(s, `▶ ${label}`, Font.semiboldSystemFont(11), C.ink); }
        else { s.borderColor = new Color("#ffffff", 0.25); s.borderWidth = 1; text(s, none, Font.mediumSystemFont(10), C.mute); }
      };
      if (kind(focus) === "live") link(okUrl(focus.stream) ? { url: focus.stream } : null, "Watch live", "No stream link yet");
      else { link(focus.vod, "Full VOD", "No full VOD found"); links.addSpacer(6); link(focus.highlights, "Highlights", "No YouTube highlights"); }
      links.addSpacer();
    }
    w.addSpacer(10);
    text(w, "Recent results", Font.boldSystemFont(13), C.mute); w.addSpacer(6);
    others.slice(0, family === "extraLarge" ? 8 : 6).forEach((m, i) => { if (i) w.addSpacer(7); rowLine(w, m); });
    if (up[0] && focus !== up[0]) { w.addSpacer(8); const d = when(up[0]); text(w, `Next: vs ${up[0].opp} · ${gname(up[0])} · ${d ? dayLabel(d) + " " + timeStr(d) : ""}`, Font.mediumSystemFont(11), C.gold2); }
  }
  w.addSpacer();
  if (offline) text(w, "Offline · showing last saved scores", Font.systemFont(9), C.dim);
  return w;
}

/* ---------- run ---------- */
const { feed, offline } = await getFeed();
if (!offline) await alerts(feed);
const family = config.runsInWidget ? config.widgetFamily : "medium";
const widget = build(feed, offline, family);
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
