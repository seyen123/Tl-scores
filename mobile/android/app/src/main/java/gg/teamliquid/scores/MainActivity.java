package gg.teamliquid.scores;

import android.Manifest;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

/** Setup screen: add the widget, allow alerts, refresh, open the full scoreboard. */
public class MainActivity extends Activity {
    private TextView status;
    private FrameLayout preview;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xFF091623);
        getWindow().setNavigationBarColor(0xFF091623);
        int pad = dp(22);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(pad, dp(36), pad, pad);
        col.setGravity(Gravity.CENTER_HORIZONTAL);

        ImageView crest = new ImageView(this);
        crest.setImageResource(R.drawable.crest);
        col.addView(crest, new LinearLayout.LayoutParams(dp(84), dp(96)));

        TextView title = text("TL Scores", 34, Color.WHITE, true);
        title.setTypeface(Typeface.create("sans-serif-condensed", Typeface.BOLD));
        col.addView(title, wrap(dp(14)));
        col.addView(text("Team Liquid's live match, or the latest results on rotation, right on your home screen.", 16, 0xFF95A9BE, false), wrap(dp(6)));

        preview = new FrameLayout(this);
        col.addView(preview, new LinearLayout.LayoutParams(dp(300), dp(170)) {{ topMargin = dp(22); }});

        AppWidgetManager mgr = getSystemService(AppWidgetManager.class);
        if (mgr != null && mgr.isRequestPinAppWidgetSupported()) {
            col.addView(button("Add widget to home screen", true, v ->
                mgr.requestPinAppWidget(new ComponentName(this, ScoreWidget.class), null, null)), full(dp(22)));
        } else {
            col.addView(text("To add it: touch and hold your home screen, tap Widgets, then find TL Scores.", 15, 0xFFEEF3F8, false), wrap(dp(22)));
        }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            col.addView(button("Allow win alerts", false, v ->
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7)), full(dp(10)));
        }
        col.addView(button("Refresh now", false, v -> refreshNow()), full(dp(10)));
        col.addView(button("Open full scoreboard", false, v -> {
            try { Feed.openPage(this).send(); } catch (Exception ignored) { }
        }), full(dp(10)));

        status = text("", 13, 0xFF95A9BE, false);
        col.addView(status, wrap(dp(18)));

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(0xFF091623);
        scroll.addView(col);
        setContentView(scroll);

        RefreshJob.schedule(this, false);
        showPreview();
        refreshNow();
    }

    private void refreshNow() {
        status.setText("Checking for new scores…");
        new Thread(() -> {
            boolean ok = Feed.refresh(getApplicationContext());
            runOnUiThread(() -> { showPreview(); updateStatus(ok); });
        }).start();
    }

    private void showPreview() {
        JSONObject feed = Feed.cached(this);
        preview.removeAllViews();
        View v = Feed.build(this, feed, false).apply(this, preview);
        preview.addView(v);
    }

    private void updateStatus(boolean ok) {
        long at = Feed.fetchedAt(this);
        String when = at == 0 ? "never" : DateUtils.getRelativeTimeSpanString(at).toString();
        JSONObject feed = Feed.cached(this);
        String updated = "";
        if (feed != null) {
            JSONArray live = feed.optJSONArray("live");
            updated = live != null && live.length() > 0 ? " · Team Liquid are live now" : "";
        }
        status.setText((ok ? "Up to date" : "Couldn't reach the score feed") + " · last checked " + when + updated
            + "\nThe widget refreshes about every 15 minutes.");
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER_HORIZONTAL);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private Button button(String label, boolean primary, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(primary ? 0xFF0B1520 : 0xFFEEF3F8);
        b.setBackgroundResource(primary ? R.drawable.btn : R.drawable.btn_dark);
        b.setMinHeight(dp(52));
        b.setOnClickListener(l);
        return b;
    }

    private LinearLayout.LayoutParams wrap(int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = top;
        return p;
    }

    private LinearLayout.LayoutParams full(int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = top;
        return p;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
