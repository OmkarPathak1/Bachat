package in.bachat.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Telephony;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.View;
import android.view.WindowInsets;
import android.app.KeyguardManager;
import android.provider.Settings;
import android.view.WindowManager;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.security.keystore.KeyProperties;
import android.widget.Button;
import android.widget.Toast;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout content,appRoot;
    private String currentTheme="light";
    private volatile String currentAccent="sun";
    private LinearLayout lockCover;
    private TextView lockTitle,lockHint;
    private Button lockButton;
    private volatile boolean unlocked=false;
    private boolean authenticating=false;
    private boolean authorized(){return !lockOn() || unlocked;}
    private int lockRequest=0;
    private static final int AUTH=107;
    private SharedPreferences lockPrefs(){return getSharedPreferences("bachat_security",MODE_PRIVATE);}
    private boolean lockOn(){return lockPrefs().getBoolean("lock",false);}
    private boolean hindi(){return lockPrefs().getBoolean("hindi",false);}
    private KeyguardManager keyguard(){return (KeyguardManager)getSystemService(KEYGUARD_SERVICE);}
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private void securitySettings(){
        try {startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));}
        catch(Exception e){Toast.makeText(this,"Open Android Settings > Security",Toast.LENGTH_LONG).show();}
    }
    private void applySecurity(){
        if(lockOn())getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }
    private void setCover(boolean visible){
        if(lockCover==null)return;
        lockTitle.setText(hindi()?"Bachat लॉक है":"Bachat is locked");
        lockHint.setText(hindi()?"फ़ोन का स्क्रीन लॉक इस्तेमाल करें।":"Use your Android screen lock to continue.");
        lockButton.setText(hindi()?"अनलॉक करें":"Unlock");
        lockCover.setVisibility(visible?View.VISIBLE:View.GONE);
        web.setVisibility(visible?View.INVISIBLE:View.VISIBLE);
    }
    private void authenticate(int request){
        if(authenticating)return;
        if(!keyguard().isDeviceSecure()){
            if(lockOn()){setCover(true);Toast.makeText(this,"Set an Android screen lock to unlock Bachat.",Toast.LENGTH_LONG).show();}
            else callback("lockNotice",JSONObject.quote("Set a PIN, pattern or password in Android Security first, then enable App lock."));
            securitySettings();return;
        }
        Intent intent=keyguard().createConfirmDeviceCredentialIntent("Bachat",hindi()?"स्क्रीन लॉक की पुष्टि करें":"Confirm your device screen lock");
        if(intent==null){callback("lockNotice",JSONObject.quote("Device authentication unavailable."));return;}
        try{lockRequest=request;authenticating=true;startActivityForResult(intent,AUTH);}
        catch(Exception e){authenticating=false;callback("lockNotice",JSONObject.quote("Could not open Android authentication."));}
    }
    private void updateLockWidget(){
        if(lockOn())io.execute(()->MoneyWidget.save(getApplicationContext(),privateWidgetData()));
    }
    private boolean liveRegistered;
    private final BroadcastReceiver liveReceiver = new BroadcastReceiver(){
        @Override public void onReceive(Context context, Intent intent){
            if(authorized() && SmsReceiver.EVENT.equals(intent.getAction())) callback("smsArrived","null");
        }
    };
    private SharedPreferences livePrefs(){return getSharedPreferences(SmsReceiver.PREFS,MODE_PRIVATE);}
    private android.webkit.ValueCallback<Uri[]> picker;
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent); setIntent(intent);
        callback("widgetTap",JSONObject.quote(route()));
    }
    private String route(){
        String value=getIntent().getStringExtra("target");
        getIntent().removeExtra("target");
        return value==null?"":value;
    }
    private final java.util.concurrent.ExecutorService io=java.util.concurrent.Executors.newSingleThreadExecutor();
    private final java.util.concurrent.atomic.AtomicBoolean scanning=new java.util.concurrent.atomic.AtomicBoolean();
    @Override protected void onDestroy(){
        if(liveRegistered){unregisterReceiver(liveReceiver);liveRegistered=false;}
        io.shutdownNow();super.onDestroy();
    }
    private String exportText;
    private static final int SMS=101, NOTIFICATIONS=102, EXPORT=103, RESTORE=104, LIVE_SMS=106;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setWebChromeClient(new android.webkit.WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,android.webkit.ValueCallback<Uri[]> cb,FileChooserParams params){
                if(!authorized()){cb.onReceiveValue(null);return true;}
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),105);}
                catch(Exception ex){picker=null;cb.onReceiveValue(null);}
                return true;
            }
        });
        web.setBackgroundColor(0xFFFFFDF6);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setAllowFileAccessFromFileURLs(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.getSettings().setBlockNetworkLoads(true);
        WebView.setWebContentsDebuggingEnabled(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                String url=r.getUrl().toString();
                if (url.equals("file:///android_asset/index.html")) return null;
                if (url.matches("file:///android_asset/(?:pig\\.png|wordmark\\.png|fonts/Nunito-(?:Regular|SemiBold|Bold|ExtraBold|Black)\\.woff2)")) return null;
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        // Use a normal Android container for the inset spacing. WebView's own
        // padding does not reliably constrain fixed/sticky HTML headers.
        FrameLayout root=new FrameLayout(this);appRoot=root;
        root.setBackgroundColor(0xFFF6F6F3);
        content=new FrameLayout(this);
        root.addView(content,new FrameLayout.LayoutParams(-1,-1));
        content.addView(web,new FrameLayout.LayoutParams(-1,-1));
        lockCover=new LinearLayout(this);
        lockCover.setOrientation(LinearLayout.VERTICAL);
        lockCover.setGravity(Gravity.CENTER);
        lockCover.setPadding(dp(24),dp(24),dp(24),dp(24));
        lockCover.setBackgroundColor(0xFFF6F6F3);
        lockCover.setClickable(true);
        TextView logo=new TextView(this);logo.setText("bachat.");logo.setTextSize(34);logo.setTextColor(0xFF191A17);logo.setTypeface(null,android.graphics.Typeface.BOLD);
        lockTitle=new TextView(this);lockTitle.setTextSize(24);lockTitle.setTextColor(0xFF191A17);lockTitle.setPadding(0,dp(18),0,0);
        lockHint=new TextView(this);lockHint.setTextSize(15);lockHint.setTextColor(0xFF555555);lockHint.setGravity(Gravity.CENTER);lockHint.setPadding(0,dp(8),0,dp(20));
        currentAccent=safeAccent(lockPrefs().getString("accent","sun"));
        lockButton=new Button(this);lockButton.setBackgroundTintList(android.content.res.ColorStateList.valueOf(accentColor(currentAccent)));lockButton.setTextColor(0xFF191A17);lockButton.setOnClickListener(v->authenticate(0));
        android.widget.ImageView pig=new android.widget.ImageView(this);pig.setImageResource(R.drawable.ic_bachat);pig.setContentDescription("Bachat");lockCover.addView(pig,new LinearLayout.LayoutParams(dp(80),dp(80)));lockCover.addView(logo);lockCover.addView(lockTitle);lockCover.addView(lockHint);lockCover.addView(lockButton,new LinearLayout.LayoutParams(-1,dp(52)));
        content.addView(lockCover,new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                android.graphics.Insets keyboard=insets.getInsets(WindowInsets.Type.ime());
                FrameLayout.LayoutParams lp=(FrameLayout.LayoutParams)content.getLayoutParams();
                int bottom=Math.max(bars.bottom,keyboard.bottom);
                if(lp.leftMargin!=bars.left||lp.topMargin!=bars.top||lp.rightMargin!=bars.right||lp.bottomMargin!=bottom){
                    lp.setMargins(bars.left,bars.top,bars.right,bottom);content.setLayoutParams(lp);
                }
                return WindowInsets.CONSUMED;
            });
            if(getWindow().getInsetsController()!=null)getWindow().getInsetsController().setSystemBarsAppearance(
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
        setContentView(root);
        root.requestApplyInsets();
        installShortcuts();
        applySecurity();
        setCover(lockOn());
        web.loadUrl("file:///android_asset/index.html");
        registerLiveReceiver();
        liveRegistered=true;
    }
    @SuppressLint("UnspecifiedRegisterReceiverFlag")
    private void registerLiveReceiver(){
        IntentFilter filter=new IntentFilter(SmsReceiver.EVENT);
        if(Build.VERSION.SDK_INT>=33)registerReceiver(liveReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(liveReceiver, filter, getPackageName()+".permission.INTERNAL_EVENT", null);
    }
    private void installShortcuts(){
        try{
            android.content.pm.ShortcutManager manager=getSystemService(android.content.pm.ShortcutManager.class);
            if(manager==null)return;
            java.util.List<android.content.pm.ShortcutInfo> shortcuts=new java.util.ArrayList<>();
            String[][] definitions={{"expense","Add expense"},{"income","Add income"},{"reports","Reports"}};
            for(String[] def:definitions){
                Intent i=new Intent(this,MainActivity.class).setAction(Intent.ACTION_VIEW).putExtra("target",def[0]);
                shortcuts.add(new android.content.pm.ShortcutInfo.Builder(this,def[0]).setShortLabel(def[1])
                    .setIcon(android.graphics.drawable.Icon.createWithResource(this,R.drawable.ic_bachat)).setIntent(i).build());
            }
            manager.setDynamicShortcuts(shortcuts);
        }catch(Exception e){android.util.Log.w("Bachat","Launcher shortcuts unavailable",e);}
    }
    private static String safeAccent(String v){
        return "jade".equals(v)||"ocean".equals(v)||"iris".equals(v)||"rose".equals(v) ? v : "sun";
    }
    private static int accentColor(String v){
        switch(safeAccent(v)){
            case "jade":return 0xFF8CE3BD;
            case "ocean":return 0xFF90CAFF;
            case "iris":return 0xFFC8B0F8;
            case "rose":return 0xFFF4ACC1;
            default:return 0xFFFFDA36;
        }
    }
    private String privateWidgetData(){
        return "{\"accent\":\""+safeAccent(currentAccent)+"\",\"amount\":\"₹ •••••\",\"brand\":\"bachat. · Private\"}";
    }
    private void setAccentMode(String v){
        String accent=safeAccent(v);
        if(accent.equals(currentAccent))return;
        currentAccent=accent;
        lockPrefs().edit().putString("accent",accent).apply();
        if(lockButton!=null)lockButton.setBackgroundTintList(android.content.res.ColorStateList.valueOf(accentColor(accent)));
        updateLockWidget();
    }
    private void setThemeMode(String theme){
        if(!theme.equals("dark")&&!theme.equals("amoled"))theme="light";
        if(theme.equals(currentTheme))return;currentTheme=theme;
        boolean dark=!theme.equals("light");
        int color=theme.equals("amoled")?0xFF000000:dark?0xFF17191B:0xFFF6F6F3;
        if(appRoot!=null)appRoot.setBackgroundColor(color);
        web.setBackgroundColor(color);
        if(Build.VERSION.SDK_INT>=30){
            android.view.WindowInsetsController ctl=getWindow().getInsetsController();
            if(ctl!=null){int flags=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;ctl.setSystemBarsAppearance(dark?0:flags,flags);}
        }else{
            int flags=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            View decor=getWindow().getDecorView();decor.setSystemUiVisibility(dark?decor.getSystemUiVisibility()&~flags:decor.getSystemUiVisibility()|flags);
            getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);
        }
    }
    private void callback(String name, String json) {
        runOnUiThread(() -> {if(!isDestroyed())web.evaluateJavascript("window."+name+" && window."+name+"("+json+")", null);});
    }
    @Override protected void onResume() {
        super.onResume();
        if(web != null){
            if(lockOn()&&!unlocked){setCover(true);}
            else {setCover(false);callback("nativeResume","null");}
        }
    }
    @Override protected void onPause(){
        if(lockOn())setCover(true);
        super.onPause();
    }
    @Override protected void onStop(){
        if(lockOn())unlocked=false;
        super.onStop();
    }
    @Override public void onBackPressed() {
        if(lockOn()&&!unlocked){finish();return;}
        web.evaluateJavascript("window.bachatBack ? window.bachatBack() : false", value -> {
            if ("false".equals(value)) super.onBackPressed();
        });
    }
    private synchronized javax.crypto.SecretKey ledgerKey(boolean create) throws Exception {
        java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        String alias="bachat.ledger.v1";
        if(ks.containsAlias(alias))return (javax.crypto.SecretKey)ks.getKey(alias,null);
        if(!create)throw new java.security.KeyStoreException("Ledger key unavailable");
        javax.crypto.KeyGenerator generator=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
        generator.init(new android.security.keystore.KeyGenParameterSpec.Builder(alias,
            android.security.keystore.KeyProperties.PURPOSE_ENCRYPT | android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }
    private synchronized String readLedger() throws Exception {
        File file=new File(getFilesDir(),"ledger.enc");
        android.util.AtomicFile atomic=new android.util.AtomicFile(file);
        byte[] bytes;
        try {bytes=atomic.readFully();} catch(FileNotFoundException e){if(file.exists() || new File(file.getPath()+".bak").exists())throw e;return "";}
        if(bytes.length<29 || bytes[0]!=1)throw new IOException("Invalid encrypted ledger");
        javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(javax.crypto.Cipher.DECRYPT_MODE,ledgerKey(false),new javax.crypto.spec.GCMParameterSpec(128,bytes,1,12));
        return new String(cipher.doFinal(bytes,13,bytes.length-13),StandardCharsets.UTF_8);
    }
    private synchronized void writeLedger(String raw) throws Exception {
        if(raw==null || raw.isEmpty())throw new IOException("Empty ledger");
        javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        File existing=new File(getFilesDir(),"ledger.enc");
        cipher.init(javax.crypto.Cipher.ENCRYPT_MODE,ledgerKey(!existing.exists() && !new File(existing.getPath()+".bak").exists()));
        byte[] iv=cipher.getIV();
        if(iv.length!=12)throw new IOException("Invalid IV");
        byte[] encrypted=cipher.doFinal(raw.getBytes(StandardCharsets.UTF_8));
        android.util.AtomicFile file=new android.util.AtomicFile(new File(getFilesDir(),"ledger.enc"));
        FileOutputStream out=file.startWrite();
        try {out.write(1);out.write(iv);out.write(encrypted);file.finishWrite(out);}
        catch(Exception e){file.failWrite(out);throw e;}
    }
    public class Bridge {
        @JavascriptInterface public String ledgerRead(){try{return readLedger();}catch(Exception e){return null;}}
        @JavascriptInterface public boolean ledgerWrite(String raw){try{writeLedger(raw);return true;}catch(Exception e){return false;}}
        @JavascriptInterface public String startRoute(){return route();}
        @JavascriptInterface public void theme(String mode){runOnUiThread(()->setThemeMode(mode));}
        @JavascriptInterface public void accent(String mode){runOnUiThread(()->setAccentMode(mode));}
        @JavascriptInterface public void shareReminder(String text){
            if(text==null||text.trim().isEmpty()||text.length()>1500)return;
            runOnUiThread(()->{
                if(lockOn()&&!unlocked)return;
                try{
                    Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
                    startActivity(Intent.createChooser(send,"Share reminder"));
                }catch(Exception e){callback("nativeNotice",JSONObject.quote("No sharing app available. Copy the message instead."));}
            });
        }
        @JavascriptInterface public void copyReminder(String text){
            if(text==null||text.trim().isEmpty()||text.length()>1500)return;
            runOnUiThread(()->{
                if(lockOn()&&!unlocked)return;
                android.content.ClipboardManager manager=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                if(manager!=null){
                    manager.setPrimaryClip(android.content.ClipData.newPlainText("Bachat reminder",text));
                    callback("nativeNotice",JSONObject.quote("Message copied."));
                }
            });
        }
        @JavascriptInterface public boolean appLockEnabled(){return lockOn();}
        @JavascriptInterface public boolean deviceSecure(){return keyguard().isDeviceSecure();}
        @JavascriptInterface public void securitySettingsOpen(){runOnUiThread(()->securitySettings());}
        @JavascriptInterface public void appLock(boolean enable){runOnUiThread(()->authenticate(enable?1:2));}
        @JavascriptInterface public void lockLanguage(String lang){lockPrefs().edit().putBoolean("hindi","hi".equals(lang)).apply();}
        @JavascriptInterface public void widget(String json){
            if(json.length()>4096)return;
            Context context=getApplicationContext();
            io.execute(()->MoneyWidget.save(context,lockOn()?privateWidgetData():json));
        }
        @JavascriptInterface public boolean smsGranted(){ return checkSelfPermission(Manifest.permission.READ_SMS)==PackageManager.PERMISSION_GRANTED; }
        @JavascriptInterface public void requestSms(){ runOnUiThread(() -> {if(authorized())requestPermissions(new String[]{Manifest.permission.READ_SMS},SMS);}); }
        @JavascriptInterface public boolean receiveGranted(){return checkSelfPermission(Manifest.permission.RECEIVE_SMS)==PackageManager.PERMISSION_GRANTED;}
        @JavascriptInterface public void requestReceive(){
            runOnUiThread(()->{
                if(!authorized())return;
                if(receiveGranted())callback("nativeReceivePermission","true");
                else requestPermissions(new String[]{Manifest.permission.RECEIVE_SMS},LIVE_SMS);
            });
        }
        @JavascriptInterface public void setLive(boolean enabled){
            if(!authorized())return;
            SharedPreferences.Editor e=livePrefs().edit().putBoolean("enabled",enabled&&receiveGranted());
            if(!enabled)e.remove("pending");e.apply();
        }
        @JavascriptInterface public boolean consumeLive(){return livePrefs().getLong("pending",0)>0;}
        @JavascriptInterface public void scanAsync(long since){
            if(!authorized()){callback("smsFailed",JSONObject.quote("Unlock Bachat first"));return;}
            if(!scanning.compareAndSet(false,true)){callback("smsFailed",JSONObject.quote("Inbox scan already running"));return;}
            io.execute(()->{
                int checked;
                try{checked=readSms(since);}
                catch(SecurityException e){scanning.set(false);callback("smsFailed",JSONObject.quote("Android denied READ_SMS"));return;}
                catch(Exception e){scanning.set(false);callback("smsFailed",JSONObject.quote("Inbox query failed: "+e.getClass().getSimpleName()));return;}
                scanning.set(false);callback("smsDone",Integer.toString(checked));
            });
        }
        private int readSms(long since) throws Exception {
            if(!smsGranted())throw new SecurityException();
            long started=System.currentTimeMillis();
            int checked=0;
            JSONArray list=new JSONArray();
            try(Cursor c=getContentResolver().query(Telephony.Sms.Inbox.CONTENT_URI,
                    new String[]{"_id","address","body","date"},"date >= ?",new String[]{Long.toString(Math.max(0,since))},"date DESC")){
                if(c==null)throw new IOException("SMS provider unavailable");
                while(c.moveToNext()){
                    if(!authorized() || Thread.currentThread().isInterrupted())throw new InterruptedException();
                    checked++;
                    String body=c.getString(2),sender=c.getString(1);
                    if(body!=null&&sender!=null&&body.length()<=4096){
                        // Broad candidate filter; parser decides whether the message is a completed transaction.
                        String lower=body.toLowerCase(java.util.Locale.ROOT);
                        if(lower.matches("(?s).*(?:\\binr\\s*|\\brs\\.?\\s*|₹|\\brupees?\\s*).*" ) && !lower.matches("(?s).*\\b(?:otp|one.time password|verification code)\\b.*")){
                            JSONObject item=new JSONObject();
                            item.put("id",c.getString(0));item.put("sender",sender);item.put("body",body);item.put("date",c.getLong(3));list.put(item);
                        }
                    }
                    if(!authorized())throw new InterruptedException();
                    if(list.length()>=30){
                        callback("smsBatch",list.toString());list=new JSONArray();Thread.sleep(50);
                    }
                    if(checked%100==0)callback("smsProgress",Integer.toString(checked));
                }
                if(!authorized())throw new InterruptedException();
                if(list.length()>0)callback("smsBatch",list.toString());
                if(livePrefs().getLong("pending",0)<=started)livePrefs().edit().remove("pending").apply();
            }
            return checked;
        }
        @JavascriptInterface public void requestNotifications(){
            if(!authorized())return;
            if(Build.VERSION.SDK_INT>=33) runOnUiThread(() -> {if(authorized())requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFICATIONS);});
            else callback("nativeNotifications","true");
        }
        @JavascriptInterface public boolean notificationsGranted(){
            return Build.VERSION.SDK_INT<33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED;
        }
        @JavascriptInterface public void scheduleReminders(String data){
            if(!authorized())throw new IllegalStateException("Unlock Bachat first");
            try { ReminderScheduler.replace(getApplicationContext(),data); }
            catch(Exception e){ callback("nativeNotice",JSONObject.quote("Reminders could not be scheduled.")); }
        }
        @JavascriptInterface public void exportFile(String filename,String text,String type) {
            runOnUiThread(() -> {
                if(!authorized())return;
                if(exportText!=null)return;
                exportText=text;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.setType("text/csv".equals(type)?"text/csv":"application/pdf".equals(type)?"application/pdf":"application/json");
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.putExtra(Intent.EXTRA_TITLE,filename);
                startActivityForResult(i,EXPORT);
            });
        }
        @JavascriptInterface public void restoreFile(){
            runOnUiThread(() -> {
                if(!authorized())return;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.setType("*/*");
                i.addCategory(Intent.CATEGORY_OPENABLE);
                startActivityForResult(i,RESTORE);
            });
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(code,permissions,results);
        boolean allowed=results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED;
        if(code==LIVE_SMS)callback("nativeReceivePermission",String.valueOf(allowed));
        if(code==SMS) callback("nativeSmsPermission",String.valueOf(allowed));
        if(code==NOTIFICATIONS) callback("nativeNotifications",String.valueOf(allowed));
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if(code==AUTH){
            authenticating=false;
            if(result==RESULT_OK){
                if(lockRequest==1||lockRequest==2)lockPrefs().edit().putBoolean("lock",lockRequest==1).commit();
                unlocked=true;
                applySecurity();setCover(false);updateLockWidget();
                if(lockOn())((android.app.NotificationManager)getSystemService(NOTIFICATION_SERVICE)).cancel("BachatDaily".hashCode());
                callback("lockChanged",String.valueOf(lockOn()));callback("nativeResume","null");
            }else {
                if(lockOn()&&!unlocked)setCover(true);else setCover(false);
                callback("lockNotice",JSONObject.quote("Authentication cancelled."));
            }
            return;
        }
        if(code==105){
            if(picker!=null)picker.onReceiveValue(android.webkit.WebChromeClient.FileChooserParams.parseResult(result,data));
            picker=null;return;
        }
        if(result!=RESULT_OK || data==null || data.getData()==null) {if(code==EXPORT)exportText=null;return;}
        Uri uri=data.getData();
        io.execute(()->{
        try {
            if(code==EXPORT && exportText!=null) {
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){ if(out==null) throw new IOException(); out.write(exportText.getBytes(StandardCharsets.UTF_8)); }
                exportText=null; callback("nativeNotice",JSONObject.quote("File saved."));
            } else if(code==RESTORE){
                try(InputStream in=getContentResolver().openInputStream(uri); ByteArrayOutputStream b=new ByteArrayOutputStream()) {
                    if(in==null) throw new IOException();
                    byte[] buffer=new byte[8192]; int n; while((n=in.read(buffer))!=-1){b.write(buffer,0,n);if(b.size()>20*1024*1024) throw new IOException("File too large");}
                    callback("nativeRestore",JSONObject.quote(b.toString("UTF-8")));
                }
            }
        } catch(Exception e){ callback("nativeNotice",JSONObject.quote("Could not read or write the selected file.")); }
        finally {if(code==EXPORT)exportText=null;}
        });
    }
}
