package gg.teamliquid.scores;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Refreshes scores every 15 minutes (Android's minimum for background jobs), plus on demand. */
public class RefreshJob extends JobService {
    private static final int PERIODIC_ID = 1001;
    private static final int NOW_ID = 1002;

    static void schedule(Context ctx, boolean now) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js == null) return;
        ComponentName cn = new ComponentName(ctx, RefreshJob.class);
        if (js.getPendingJob(PERIODIC_ID) == null) {
            js.schedule(new JobInfo.Builder(PERIODIC_ID, cn)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(15 * 60 * 1000L)
                .setPersisted(true)
                .build());
        }
        if (now) {
            js.schedule(new JobInfo.Builder(NOW_ID, cn)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .build());
        }
    }

    static void cancel(Context ctx) {
        JobScheduler js = ctx.getSystemService(JobScheduler.class);
        if (js != null) js.cancelAll();
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            boolean ok = Feed.refresh(getApplicationContext());
            jobFinished(params, !ok && params.getJobId() == NOW_ID);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
