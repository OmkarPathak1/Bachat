package in.bachat.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Telephony;

/** Records only a local pending-inbox timestamp, never SMS content or identifiers. */
public final class SmsReceiver extends BroadcastReceiver {
    static final String PREFS = "sms_live";
    static final String EVENT = "in.bachat.app.INBOX_CHANGED";
    @Override public void onReceive(Context context, Intent intent) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean("enabled", false)) return;
        // The OS owns the protected SMS broadcast. Use the inbox after delivery;
        // no PDU or raw message is persisted here.
        synchronized (SmsReceiver.class) {
            prefs.edit().putLong("pending", System.currentTimeMillis()).apply();
        }
        try {
            android.telephony.SmsMessage[] parts = Telephony.Sms.Intents.getMessagesFromIntent(intent);
            StringBuilder body = new StringBuilder();
            if (parts != null) for (android.telephony.SmsMessage part : parts)
                if (part != null && part.getMessageBody() != null) body.append(part.getMessageBody());
            String text = body.toString().toLowerCase(java.util.Locale.ROOT);
            if (text.length() <= 4096 && text.matches("(?s).*(?:\\binr\\s*|\\brs\\.?\\s*|₹|\\brupees?\\s*).*")
                    && text.matches("(?s).*\\b(?:debited|credited|spent|paid|withdrawn|deducted|charged|deposited|refunded|reversed|received|sent|(?:dr|cr)\\.?\\s+(?:inr|rs|from|to|by|with))\\b.*")
                    && !text.matches("(?s).*\\b(?:otp|one.time password|verification code|failed|declined|pending|request)\\b.*"))
                showReview(context);
        } catch (RuntimeException ignored) {
            // Inbox scanning remains available if a message cannot be decoded.
        }
        context.sendBroadcast(new Intent(EVENT).setPackage(context.getPackageName()), context.getPackageName()+".permission.INTERNAL_EVENT");
    }
    private static void showReview(Context context) {
        if (android.os.Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
        android.app.NotificationManager manager = context.getSystemService(android.app.NotificationManager.class);
        if (manager == null) return;
        manager.createNotificationChannel(new android.app.NotificationChannel("sms_review", "Bank transaction review", android.app.NotificationManager.IMPORTANCE_HIGH));
        Intent open = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra("target", "sms");
        android.app.PendingIntent pending = android.app.PendingIntent.getActivity(context, 103, open,
            android.app.PendingIntent.FLAG_IMMUTABLE | android.app.PendingIntent.FLAG_UPDATE_CURRENT);
        android.app.Notification notification = new android.app.Notification.Builder(context, "sms_review")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("Review bank transaction")
            .setContentText("Open Bachat to reconcile or add this payment.")
            .setVisibility(android.app.Notification.VISIBILITY_PRIVATE)
            .setContentIntent(pending).setAutoCancel(true).build();
        manager.notify(103, notification);
    }

}
