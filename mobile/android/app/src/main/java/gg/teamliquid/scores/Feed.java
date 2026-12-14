package gg.teamliquid.scores;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

/** Fetches feed.json, renders the home screen widgets and raises alerts for wins and live matches. */
final class Feed {
    private static final String PREFS = "tl_scores";
    private static final String CHANNEL = "alerts";
    private static final int MAX_SLIDES = 8;

    private Feed() {}

    /** Downloads the feed and redraws every widget. Returns false if the download failed. */
    static boolean refresh(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            String body = download(BuildConfig.FEED_URL + "?t=" + System.currentTimeMillis());
            JSONObject feed = new JSONObject(body);
            if (!feed.has("recent")) throw new IllegalStateException("not a score feed");
            p.edit().putString("feed", body).putLong("fetchedAt", System.currentTimeMillis()).apply();
            alert(ctx, p, feed);
            renderAll(ctx, feed, false);
            return true;
        } catch (Exception e) {
            renderAll(ctx, cached(ctx), true);
            return false;
        }
    }

    static JSONObject cached(Context ctx) {
        String s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("feed", null);
        try { return s == null ? null : new JSONObject(s); } catch (Exception e) { return null; }
    }

    static long fetchedAt(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("fetchedAt", 0);
    }

    private static String download(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(15000);
        c.setUseCaches(false);
        c.setRequestProperty("User-Agent", "TLScores-Android/" + BuildConfig.VERSION_NAME);
        try {
            if (c.getResponseCode() != 200) throw new IllegalStateException("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return out.toString("UTF-8");
            }
        } finally {
            c.disconnect();
        }
    }

    /* ---------- widgets ---------- */

    static void renderAll(Context ctx, JSONObject feed, boolean offline) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, ScoreWidget.class));
        if (ids.length == 0) return;
        RemoteViews views = build(ctx, feed, offline);
        mgr.updateAppWidget(ids, views);
    }

    static RemoteViews build(Context ctx, JSONObject feed, boolean offline) {
        RemoteViews root = new RemoteViews(ctx.getPackageName(), R.layout.widget);
        root.setOnClickPendingIntent(R.id.root, openPage(ctx));
        root.removeAllViews(R.id.flipper);
        List<JSONObject> slides = new ArrayList<>();
        if (feed != null) {
            JSONArray live = feed.optJSONArray("live");
            JSONArray recent = feed.optJSONArray("recent");
            if (live != null && live.length() > 0) {
                for (int i = 0; i < live.length() && slides.size() < MAX_SLIDES; i++) addIfObject(slides, live.opt(i));
            } else if (recent != null) {
                for (int i = 0; i < recent.length() && slides.size() < MAX_SLIDES; i++) addIfObject(slides, recent.opt(i));
            }
        }
        if (slides.isEmpty()) {
            root.setViewVisibility(R.id.empty, android.view.View.VISIBLE);
            root.setTextViewText(R.id.empty_text, offline ? "Can't reach the score feed yet. Tap to open the scoreboard." : "Loading Team Liquid scores…");
            return root;
        }
        root.setViewVisibility(R.id.empty, android.view.View.GONE);
        for (JSONObject m : slides) root.addView(R.id.flipper, slide(ctx, m, offline));
        return root;
    }

    private static void addIfObject(List<JSONObject> list, Object o) {
        if (o instanceof JSONObject) list.add((JSONObject) o);
    }

    private static RemoteViews slide(Context ctx, JSONObject m, boolean offline) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_slide);
        String kind = kind(m);
        int tl = m.optInt("tl"), op = m.optInt("op");
        v.setTextViewText(R.id.game, gameName(m).toUpperCase(Locale.ROOT));
        v.setTextColor(R.id.game, accent(m));
        v.setInt(R.id.slide_root, "setBackgroundResource", slideBg(m));
        watch(ctx, v, m, kind);
        v.setTextViewText(R.id.chip, verdict(m));
        int chip = kind.equals("live") ? R.drawable.chip_live : kind.equals("win") ? R.drawable.chip_win : R.drawable.chip_loss;
        v.setInt(R.id.chip, "setBackgroundResource", chip);
        v.setTextColor(R.id.chip, kind.equals("win") ? 0xFF0B1520 : 0xFFFFFFFF);
        v.setTextViewText(R.id.score, kind.equals("up") ? "vs" : tl + " – " + op);
        v.setTextColor(R.id.score, kind.equals("up") || kind.equals("loss") ? 0xFFA9BACB : 0xFFFFFFFF);
        String tlName = m.optString("tlName", "");
        v.setTextViewText(R.id.opp, (tlName.isEmpty() ? "" : tlName + " ") + "vs " + m.optString("opp", "TBD"));
        String event = m.optString("event", "");
        String stage = m.optString("stage", "");
        v.setTextViewText(R.id.event, stage.isEmpty() ? event : event + " · " + stage);
        String when;
        if (kind.equals("live")) when = m.optString("now", "Live now");
        else when = dayLabel(m);
        if (offline) when = when + " · offline";
        v.setTextViewText(R.id.when, when);
        v.setTextColor(R.id.when, kind.equals("live") ? 0xFFFF5357 : (kind.equals("win") && m.optBoolean("title")) ? 0xFFEAD98E : 0xFF95A9BE);
        return v;
    }

    /** Full VOD and highlights buttons, or a plain statement when none was found. */
    private static void watch(Context ctx, RemoteViews v, JSONObject m, String kind) {
        if (kind.equals("up")) { v.setViewVisibility(R.id.watch, android.view.View.GONE); return; }
        if (kind.equals("live")) {
            link(ctx, v, R.id.vod, m.optString("stream", ""), "▶ Watch live", "No stream link yet");
            v.setViewVisibility(R.id.hl, android.view.View.GONE);
            return;
        }
        JSONObject vod = m.optJSONObject("vod"), hl = m.optJSONObject("highlights");
        link(ctx, v, R.id.vod, vod == null ? "" : vod.optString("url", ""), "▶ Full VOD", "No full VOD found");
        link(ctx, v, R.id.hl, hl == null ? "" : hl.optString("url", ""), "▶ Highlights", "No YouTube highlights");
    }

    private static void link(Context ctx, RemoteViews v, int id, String url, String label, String none) {
        if (url.startsWith("https://")) {
            v.setTextViewText(id, label);
            v.setInt(id, "setBackgroundResource", R.drawable.watch_btn);
            v.setTextColor(id, 0xFFEEF3F8);
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            v.setOnClickPendingIntent(id, PendingIntent.getActivity(ctx, url.hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        } else {
            v.setTextViewText(id, none);
            v.setInt(id, "setBackgroundResource", R.drawable.watch_none);
            v.setTextColor(id, 0xFF95A9BE);
        }
    }

    static int accent(JSONObject m) {
        switch (m.optString("game")) {
            case "dota2": return 0xFFFF5B45;
            case "cs2": return 0xFFF5A623;
            case "lol": return 0xFF1FD1C9;
            case "val": return 0xFFFF4F6A;
            case "r6": return 0xFF5B9DFF;
            case "mlbb": return 0xFF8F7BFF;
            case "rl": return 0xFF2FA8FF;
            case "ow": return 0xFFFF9C1A;
            case "apex": return 0xFFFF4A3D;
            case "hok": return 0xFFE5B83A;
            case "sc2": return 0xFF4FB6FF;
            case "chess": return 0xFFD9E1E8;
            default: return 0xFFCDB553;
        }
    }

    static int slideBg(JSONObject m) {
        switch (m.optString("game")) {
            case "dota2": return R.drawable.slide_dota2;
            case "cs2": return R.drawable.slide_cs2;
            case "lol": return R.drawable.slide_lol;
            case "val": return R.drawable.slide_val;
            case "r6": return R.drawable.slide_r6;
            case "mlbb": return R.drawable.slide_mlbb;
            case "rl": return R.drawable.slide_rl;
            case "ow": return R.drawable.slide_ow;
            case "apex": return R.drawable.slide_apex;
            case "hok": return R.drawable.slide_hok;
            case "sc2": return R.drawable.slide_sc2;
            case "chess": return R.drawable.slide_chess;
            default: return R.drawable.slide_other;
        }
    }

    static PendingIntent openPage(Context ctx) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.PAGE_URL));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(ctx, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /* ---------- match helpers ---------- */

    static String kind(JSONObject m) {
        String s = m.optString("status");
        if (s.equals("live")) return "live";
        if (s.equals("upcoming")) return "up";
        int tl = m.optInt("tl"), op = m.optInt("op");
        return tl > op ? "win" : tl < op ? "loss" : "draw";
    }

    static String verdict(JSONObject m) {
        switch (kind(m)) {
            case "live": return "LIVE";
            case "up": return "NEXT";
            case "win": return m.optBoolean("title") ? "CHAMPS" : "WIN";
            case "loss": return "LOSS";
            default: return "DRAW";
        }
    }

    static String gameName(JSONObject m) {
        switch (m.optString("game")) {
            case "dota2": return "Dota 2";
            case "cs2": return "CS2";
            case "lol": return "League of Legends";
            case "val": return "VALORANT";
            case "r6": return "Rainbow Six Siege";
            case "mlbb": return "Mobile Legends";
            case "rl": return "Rocket League";
            case "ow": return "Overwatch";
            case "apex": return "Apex Legends";
            case "hok": return "Honor of Kings";
            case "sc2": return "StarCraft II";
            case "chess": return "Chess";
            default: return m.optString("gameName", "Esports");
        }
    }

    static ZonedDateTime when(JSONObject m) {
        ZoneId zone = ZoneId.systemDefault();
        try {
            String start = m.optString("start", "");
            if (!start.isEmpty()) return Instant.parse(start).atZone(zone);
        } catch (Exception ignored) { }
        try {
            String date = m.optString("date", "");
            if (!date.isEmpty()) return LocalDate.parse(date).atTime(12, 0).atZone(zone);
        } catch (Exception ignored) { }
        return null;
    }

    static String dayLabel(JSONObject m) {
        ZonedDateTime d = when(m);
        if (d == null) return "";
        long days = ChronoUnit.DAYS.between(d.toLocalDate(), LocalDate.now());
        String day;
        if (days == 0) day = "Today";
        else if (days == 1) day = "Yesterday";
        else if (days == -1) day = "Tomorrow";
        else if (days > 1 && days < 7) day = d.format(DateTimeFormatter.ofPattern("EEEE", Locale.getDefault()));
        else day = d.format(DateTimeFormatter.ofPattern("MMM d", Locale.getDefault()));
        if (kind(m).equals("up") && !m.optString("start", "").isEmpty()) day += " · " + d.format(DateTimeFormatter.ofPattern("h:mm a", Locale.getDefault()));
        return day;
    }

    /* ---------- alerts ---------- */

    private static void alert(Context ctx, SharedPreferences p, JSONObject feed) throws Exception {
        String seenRaw = p.getString("seen", null);
        boolean first = seenRaw == null;
        JSONObject seen = first ? new JSONObject() : new JSONObject(seenRaw);
        List<String[]> out = new ArrayList<>();
        for (String list : new String[]{"live", "recent"}) {
            JSONArray a = feed.optJSONArray(list);
            if (a == null) continue;
            for (int i = 0; i < a.length(); i++) {
                JSONObject m = a.optJSONObject(i);
                if (m == null || !m.has("id")) continue;
                String id = m.optString("id");
                String key = m.optString("status") + "|" + m.optInt("tl") + "|" + m.optInt("op");
                String prev = seen.optString(id, null);
                seen.put(id, key);
                if (first || key.equals(prev)) continue;
                String prevStatus = prev == null ? "" : prev.split("\\|")[0];
                String opp = m.optString("opp", "their opponent");
                String score = m.optInt("tl") + "–" + m.optInt("op");
                if (m.optString("status").equals("live") && !prevStatus.equals("live")) {
                    out.add(new String[]{"Team Liquid are live", gameName(m) + " vs " + opp + " · " + m.optString("event", "")});
                }
                ZonedDateTime d = when(m);
                boolean fresh = d != null && ChronoUnit.HOURS.between(d, ZonedDateTime.now()) < 72;
                if (m.optString("status").equals("final") && !prevStatus.equals("final") && fresh && kind(m).equals("win")) {
                    boolean title = m.optBoolean("title");
                    out.add(new String[]{
                        title ? "Champions!" : "Team Liquid win!",
                        title ? m.optString("event") + ": " + score + " over " + opp + " (" + gameName(m) + ")"
                              : score + " vs " + opp + " · " + gameName(m) + ", " + m.optString("event", "")});
                }
            }
        }
        // Keep the seen list from growing forever.
        if (seen.length() > 120) {
            JSONObject trimmed = new JSONObject();
            Iterator<String> keys = seen.keys();
            int skip = seen.length() - 120;
            while (keys.hasNext()) { String k = keys.next(); if (skip-- > 0) continue; trimmed.put(k, seen.get(k)); }
            seen = trimmed;
        }
        p.edit().putString("seen", seen.toString()).apply();
        if (out.isEmpty()) return;

        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, ctx.getString(R.string.channel_name), NotificationManager.IMPORTANCE_HIGH));
        int n = 0;
        for (String[] a : out) {
            if (n++ >= 3) break;
            Notification note = new Notification.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_horse)
                .setColor(0xFFCDB553)
                .setContentTitle(a[0])
                .setContentText(a[1])
                .setStyle(new Notification.BigTextStyle().bigText(a[1]))
                .setContentIntent(openPage(ctx))
                .setAutoCancel(true)
                .build();
            try { nm.notify((a[0] + a[1]).hashCode(), note); } catch (SecurityException ignored) { }
        }
    }
}
