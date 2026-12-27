package in.bachat.app;
import android.app.*;
import android.content.*;
import android.os.Build;
import android.content.pm.PackageManager;

public class ReminderReceiver extends BroadcastReceiver{
    @Override public void onReceive(Context c,Intent intent){
        ReminderScheduler.wake(c.getApplicationContext(),goAsync());
    }
    static void show(Context c,String message){
        if(Build.VERSION.SDK_INT>=33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
        NotificationManager manager=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        manager.createNotificationChannel(new NotificationChannel("payments","Payment reminders",NotificationManager.IMPORTANCE_HIGH));
        Intent open=new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("target","payments");
        PendingIntent p=PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        if(c.getSharedPreferences("bachat_security",Context.MODE_PRIVATE).getBoolean("lock",false) || c.getSharedPreferences("bachat_security",Context.MODE_PRIVATE).getBoolean("privateNotifications",true))message="Payment reminder · open Bachat";
        String title="Bachat reminders",id="BachatDaily";
        Notification n=new Notification.Builder(c,"payments").setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title).setContentText(message).setStyle(new Notification.BigTextStyle().bigText(message)).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(p).build();
        manager.notify(id.hashCode(),n);
    }
}
