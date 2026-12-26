package in.bachat.app;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i){ReminderScheduler.wake(c.getApplicationContext(),goAsync());}
}
