package in.bachat.app;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import org.json.JSONObject;
public class MoneyWidget extends AppWidgetProvider {
    static void save(Context c,String data){
        SharedPreferences prefs=c.getSharedPreferences("widget",0);
        if(data.equals(prefs.getString("summary","")))return;
        prefs.edit().putString("summary",data).apply();
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        for(Class<?> cls:new Class<?>[]{SmallWidget.class,MediumWidget.class,LargeWidget.class}){
            int[] ids=manager.getAppWidgetIds(new ComponentName(c,cls));
            if(ids.length>0)update(c,manager,ids,cls);
        }
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){update(c,manager,ids,getClass());}
    static PendingIntent tap(Context c,String action){
        Intent i=new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("target",action);
        return PendingIntent.getActivity(c,action.hashCode(),i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void update(Context c,AppWidgetManager manager,int[] ids,Class<?> cls){
        boolean small=cls==SmallWidget.class,large=cls==LargeWidget.class;
        RemoteViews v=new RemoteViews(c.getPackageName(),small?R.layout.bachat_small:large?R.layout.bachat_large:R.layout.bachat_medium);
        JSONObject data;
        try{data=new JSONObject(c.getSharedPreferences("widget",0).getString("summary","{}"));}catch(Exception e){data=new JSONObject();}
        int background=R.drawable.widget_bg;
        switch(data.optString("accent","sun")){
            case "sand": background=R.drawable.widget_sand; break;
            case "navy": background=R.drawable.widget_navy; break;
            case "copper": background=R.drawable.widget_copper; break;
            case "mono": background=R.drawable.widget_mono; break;
            case "matcha": background=R.drawable.widget_matcha; break;
            case "jade": background=R.drawable.widget_jade; break;
            case "ocean": background=R.drawable.widget_ocean; break;
            case "iris": background=R.drawable.widget_iris; break;
            case "rose": background=R.drawable.widget_rose; break;
        }
        v.setInt(R.id.panel,"setBackgroundResource",background);
        String color=data.optString("color",data.optString("accent",""));
        if(android.os.Build.VERSION.SDK_INT>=31 && color.matches("#[A-Fa-f0-9]{6}")){
            v.setColorStateList(R.id.panel,"setBackgroundTintList",
                    android.content.res.ColorStateList.valueOf(android.graphics.Color.parseColor(color)));
        }
        boolean minimal=data.optBoolean("quiet",false);
        if(!small){
            v.setViewVisibility(R.id.context_label,minimal?android.view.View.GONE:android.view.View.VISIBLE);
            v.setViewVisibility(R.id.flow,minimal?android.view.View.GONE:android.view.View.VISIBLE);
        }
        if(large){
            v.setViewVisibility(R.id.upcoming,minimal?android.view.View.GONE:android.view.View.VISIBLE);
            v.setViewVisibility(R.id.budget,minimal?android.view.View.GONE:android.view.View.VISIBLE);
        }
        v.setTextViewText(R.id.brand,data.optString("brand","Bachat"));
        if(!small)v.setTextViewText(R.id.context_label,data.optString("context",""));
        v.setTextViewText(R.id.amount,data.optString("amount","Open Bachat"));
        v.setOnClickPendingIntent(R.id.panel,tap(c,"home"));
        if(!small){
            v.setTextViewText(R.id.flow,data.optString("flow","Tap to view activity"));
            v.setOnClickPendingIntent(R.id.flow,tap(c,"ledger"));
            v.setOnClickPendingIntent(R.id.spend,tap(c,"expense"));
            v.setOnClickPendingIntent(R.id.receive,tap(c,"income"));
            v.setOnClickPendingIntent(R.id.report,tap(c,"reports"));
        }
        if(large){
            v.setTextViewText(R.id.upcoming,data.optString("upcoming","Calendar ›"));
            v.setTextViewText(R.id.budget,data.optString("budget","Budgets and goals ›"));
            v.setOnClickPendingIntent(R.id.upcoming,tap(c,"payments"));
            v.setOnClickPendingIntent(R.id.budget,tap(c,"budgets"));
        }
        manager.updateAppWidget(ids,v);
    }
}
