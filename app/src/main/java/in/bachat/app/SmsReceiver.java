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
        prefs.edit().putLong("pending", System.currentTimeMillis()).apply();
        context.sendBroadcast(new Intent(EVENT).setPackage(context.getPackageName()), context.getPackageName()+".permission.INTERNAL_EVENT");
    }
}
