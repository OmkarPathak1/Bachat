package in.bachat.app;
import android.app.*;
import android.content.*;
import org.json.*;
import java.util.concurrent.*;

final class ReminderScheduler {
    static final ExecutorService worker=Executors.newSingleThreadExecutor();
    static final String PREF="reminder_jobs", KEY="jobs";
    static void replace(Context c,String data){
        worker.execute(()->{
            try {
                SharedPreferences prefs=c.getSharedPreferences(PREF,0);
                if(!data.equals(prefs.getString(KEY,"[]"))) prefs.edit().putString(KEY,data).commit();
                arm(c,new JSONArray(data),false);
            } catch(Exception e){android.util.Log.e("Bachat","Reminder update failed",e);}
        });
    }
    static void wake(Context c,BroadcastReceiver.PendingResult result){
        worker.execute(()->{
            try {arm(c,new JSONArray(c.getSharedPreferences(PREF,0).getString(KEY,"[]")),true);}
            catch(Exception e){android.util.Log.e("Bachat","Reminder refresh failed",e);}
            finally {result.finish();}
        });
    }
    // One Android alarm for the entire ledger. Refresh it after delivery.
    private static void arm(Context c,JSONArray jobs,boolean deliver)throws Exception{
        SharedPreferences prefs=c.getSharedPreferences(PREF,0);
        long now=System.currentTimeMillis(),next=Long.MAX_VALUE,last=prefs.getLong("delivered",0),latest=last;
        int count=0;String message="";
        for(int n=0;n<jobs.length();n++){
            JSONObject j=jobs.getJSONObject(n);
            long time=j.getLong("at");
            if(time>now)next=Math.min(next,time);
            else if(deliver && time>last && now-time<86400000L){
                count++;message=j.optString("message");latest=Math.max(latest,time);
            }
        }
        PendingIntent p=PendingIntent.getBroadcast(c,2,new Intent(c,ReminderReceiver.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        AlarmManager manager=c.getSystemService(AlarmManager.class);
        if(next==Long.MAX_VALUE)manager.cancel(p);
        else manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,p);
        if(count>0){
            ReminderReceiver.show(c,count==1?message:count+" payment reminders today. Open Calendar for details.");
            prefs.edit().putLong("delivered",latest).apply();
        }
    }
}
