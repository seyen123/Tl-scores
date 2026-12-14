package gg.teamliquid.scores;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** The home screen widget. Draws cached scores at once, then asks the background job for fresh ones. */
public class ScoreWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        mgr.updateAppWidget(ids, Feed.build(ctx, Feed.cached(ctx), false));
        RefreshJob.schedule(ctx, true);
    }

    @Override
    public void onEnabled(Context ctx) {
        RefreshJob.schedule(ctx, true);
    }

    @Override
    public void onDisabled(Context ctx) {
        RefreshJob.cancel(ctx);
    }
}
