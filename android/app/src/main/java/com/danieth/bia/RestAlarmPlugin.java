package com.danieth.bia;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RestAlarm")
public class RestAlarmPlugin extends Plugin {
    private static final int ALARM_REQ_CODE = 1001;

    @Override
    public void load() {
        RestAlarmReceiver.ensureChannel(getContext());
    }

    private PendingIntent buildAlarmIntent(Context ctx, String body, int flags) {
        Intent intent = new Intent(ctx, RestAlarmReceiver.class);
        if (body != null) intent.putExtra(RestAlarmReceiver.EXTRA_BODY, body);
        return PendingIntent.getBroadcast(ctx, ALARM_REQ_CODE, intent, flags | PendingIntent.FLAG_IMMUTABLE);
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        Long atMs = call.getLong("at");
        if (atMs == null || atMs <= System.currentTimeMillis()) {
            call.resolve();
            return;
        }
        String body = call.getString("body", "Toca tu siguiente serie en Bía");
        Context ctx = getContext();
        RestAlarmReceiver.ensureChannel(ctx);

        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) {
            call.resolve();
            return;
        }

        PendingIntent oldPi = buildAlarmIntent(ctx, null, PendingIntent.FLAG_NO_CREATE);
        if (oldPi != null) {
            am.cancel(oldPi);
            oldPi.cancel();
        }
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(RestAlarmReceiver.NOTIF_ID);

        PendingIntent pi = buildAlarmIntent(ctx, body, PendingIntent.FLAG_UPDATE_CURRENT);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
                }
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
        }
        call.resolve();
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        boolean clearDelivered = Boolean.TRUE.equals(call.getBoolean("clearDelivered", true));
        Context ctx = getContext();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = buildAlarmIntent(ctx, null, PendingIntent.FLAG_NO_CREATE);
        if (am != null && pi != null) {
            am.cancel(pi);
            pi.cancel();
        }
        if (clearDelivered) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(RestAlarmReceiver.NOTIF_ID);
        }
        call.resolve();
    }
}
