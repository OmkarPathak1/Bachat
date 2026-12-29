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
    // Compile once for long history scans. Matching only selects candidates for local parsing.
    private static final java.util.regex.Pattern SMS_INR = java.util.regex.Pattern.compile("\\binr|\\brs\\.?|₹|\\brupees?\\b");
    private static final java.util.regex.Pattern SMS_SECRET = java.util.regex.Pattern.compile("\\b(?:otp|one.time password|verification code)\\b");
    private static final java.util.regex.Pattern SMS_BALANCE = java.util.regex.Pattern.compile("\\b(?:avl|avbl|avlbl|avlb|avail|available|current|closing|new|remaining|clear|net)?\\.?\\s{0,5}bal(?:ance)?\\b");
    private static final java.util.regex.Pattern SMS_ACCOUNT = java.util.regex.Pattern.compile("\\b(?:a[./-]?c|acct|account)\\s*(?:no\\.?|ending(?: in| with)?)?\\s*[:#.-]?\\s*[x*•0-9 -]{0,30}[0-9]{4}");
    private static final java.util.regex.Pattern SMS_FOREIGN = java.util.regex.Pattern.compile("\\b(?:usd|eur|gbp|aed|cad|aud)\\b|[$€£]");
    private WebView web;
    private FrameLayout content,appRoot;
    private String currentTheme="light";
    private volatile String currentAccent="sun";
    private LinearLayout lockCover;
    private TextView lockTitle,lockHint;
    private Button lockButton;
    private TextView lockBrand;
    private volatile boolean unlocked=false;
    private boolean appLoaded=false;
    private void loadApp() {
        if (!appLoaded && authorized()) {
            appLoaded=true;
            web.loadUrl("file:///android_asset/index.html");
        }
    }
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
    private boolean liveRegistered, observingInbox;
    private final android.database.ContentObserver inboxObserver =
            new android.database.ContentObserver(new android.os.Handler(android.os.Looper.getMainLooper())) {
        @Override public void onChange(boolean selfChange) {
            if (observingInbox && authorized() && livePrefs().getBoolean("enabled", false))
                callback("smsArrived", "null");
        }
    };
    private void observeInbox(boolean enabled) {
        if (enabled == observingInbox || (enabled && isDestroyed())) return;
        try {
            if (enabled) getContentResolver().registerContentObserver(
                    Telephony.Sms.CONTENT_URI, true, inboxObserver);
            else getContentResolver().unregisterContentObserver(inboxObserver);
            observingInbox = enabled;
        } catch (SecurityException ignored) {
            // Some providers only allow inbox queries. Keep the broadcast fallback.
        }
    }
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
        observeInbox(false);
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
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(params.getAcceptTypes()!=null && java.util.Arrays.stream(params.getAcceptTypes()).anyMatch(t -> t.contains("csv") || t.contains("text/")) ? "*/*" : "image/*"),105);}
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
        lockCover.setPadding(dp(32),dp(24),dp(32),dp(24));
        lockCover.setClickable(true);
        lockBrand=new TextView(this);lockBrand.setText("bachat.");lockBrand.setTextSize(32);
        lockBrand.setGravity(Gravity.CENTER);lockBrand.setTypeface(null,android.graphics.Typeface.BOLD);
        lockTitle=new TextView(this);lockTitle.setTextSize(24);lockTitle.setGravity(Gravity.CENTER);
        lockTitle.setTypeface(null,android.graphics.Typeface.BOLD);lockTitle.setPadding(0,dp(24),0,0);
        lockHint=new TextView(this);lockHint.setTextSize(15);lockHint.setGravity(Gravity.CENTER);
        lockHint.setPadding(0,dp(8),0,dp(24));
        currentAccent=safeAccent(lockPrefs().getString("accent","sun"));
        lockButton=new Button(this);lockButton.setAllCaps(false);
        lockButton.setOnClickListener(v->authenticate(0));
        android.widget.ImageView pig=new android.widget.ImageView(this);
        pig.setImageResource(R.drawable.ic_bachat);pig.setContentDescription("Bachat");
        lockCover.addView(pig,new LinearLayout.LayoutParams(dp(76),dp(76)));
        lockCover.addView(lockBrand,new LinearLayout.LayoutParams(-1,-2));
        lockCover.addView(lockTitle,new LinearLayout.LayoutParams(-1,-2));
        lockCover.addView(lockHint,new LinearLayout.LayoutParams(-1,-2));
        lockCover.addView(lockButton,new LinearLayout.LayoutParams(-1,dp(54)));
        styleLockCover();setThemeMode(lockPrefs().getString("theme","light"));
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
        loadApp();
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
        if(v!=null && v.matches("#[a-fA-F0-9]{6}"))return v;
        return "jade".equals(v)||"ocean".equals(v)||"iris".equals(v)||"rose".equals(v) ? v : "sun";
    }
    private static int accentColor(String v){
        if(safeAccent(v).startsWith("#"))return android.graphics.Color.parseColor(v);
        switch(safeAccent(v)){
            case "jade":return 0xFF8CE3BD;
            case "ocean":return 0xFF90CAFF;
            case "iris":return 0xFFC8B0F8;
            case "rose":return 0xFFF4ACC1;
            default:return 0xFFFFDA36;
        }
    }
    private String privateWidgetData(){
        return "{\"accent\":\""+safeAccent(currentAccent)+"\",\"amount\":\"₹ •••••\",\"brand\":\"Private\"}";
    }
    private void styleLockCover(){
        if(lockCover==null)return;
        boolean dark=!"light".equals(currentTheme);
        lockCover.setBackgroundColor("amoled".equals(currentTheme)?0xFF000000:dark?0xFF181C1E:0xFFF6F6F3);
        int ink=dark?0xFFF1F2EF:0xFF191A17;
        lockBrand.setTextColor(ink);lockTitle.setTextColor(ink);
        lockHint.setTextColor(dark?0xFFB8BDBB:0xFF555555);
        android.graphics.drawable.GradientDrawable shape=new android.graphics.drawable.GradientDrawable();
        shape.setColor(accentColor(currentAccent));shape.setCornerRadius(dp(18));
        lockButton.setBackgroundTintList(null);
        lockButton.setBackground(new android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(0x33000000),shape,null));
        lockButton.setTextColor(0xFF191A17);
        lockButton.setStateListAnimator(null);
    }
    private void setAccentMode(String v){
        String accent=safeAccent(v);
        if(accent.equals(currentAccent))return;
        currentAccent=accent;
        lockPrefs().edit().putString("accent",accent).apply();
        styleLockCover();
        updateLockWidget();
    }
    private void setThemeMode(String theme){
        if(!theme.equals("dark")&&!theme.equals("amoled"))theme="light";
        if(theme.equals(currentTheme))return;
        lockPrefs().edit().putString("theme",theme).apply();
        currentTheme=theme;styleLockCover();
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
            else {setCover(false);loadApp();callback("nativeResume","null");}
        }
    }
    @Override protected void onPause(){
        if(lockOn())setCover(true);
        super.onPause();
    }
    @Override protected void onStop(){
        if(lockOn()) {
            clearVaultSession();
            unlocked=false;
            if(appLoaded && web!=null) {
                appLoaded=false;
                web.loadUrl("about:blank");
                web.clearHistory();
            }
        }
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
    private static final String STRONG_ALIAS="bachat.ledger.strongbox.v1";
    private javax.crypto.SecretKey strongKey(boolean create) throws Exception {
        if(Build.VERSION.SDK_INT<28)throw new UnsupportedOperationException("StrongBox requires Android 9");
        java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(STRONG_ALIAS))return (javax.crypto.SecretKey)ks.getKey(STRONG_ALIAS,null);
        if(!create)throw new java.security.KeyStoreException("StrongBox key unavailable");
        javax.crypto.KeyGenerator gen=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
        gen.init(new android.security.keystore.KeyGenParameterSpec.Builder(STRONG_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setIsStrongBoxBacked(true).build());
        return gen.generateKey();
    }
    private synchronized void recordStorageDiagnostic(String reason){
        // Only fixed error codes, a timestamp and count are stored.
        SharedPreferences d=getSharedPreferences("storage_diagnostics",MODE_PRIVATE);
        d.edit().putString("reason",reason).putLong("time",System.currentTimeMillis())
            .putInt("count",Math.min(1000000,d.getInt("count",0)+1)).apply();
    }
    private File ledgerFile(){return new File(getFilesDir(),"ledger.enc");}
    private int ledgerVersion() throws Exception {
        android.util.AtomicFile f=new android.util.AtomicFile(ledgerFile());
        try(FileInputStream in=f.openRead()){int v=in.read();if(v!=1&&v!=2&&v!=3)throw new IOException("Invalid ledger version");return v;}
        catch(FileNotFoundException e){if(ledgerFile().exists()||new File(ledgerFile().getPath()+".bak").exists())throw e;return 0;}
    }
    private javax.crypto.SecretKey keyForVersion(int version,boolean create) throws Exception {
        if(version==2)return strongKey(create);
        if(version==1)return ledgerKey(create);
        throw new IOException("Invalid ledger version");
    }
    private static final String VAULT_ALIAS="bachat.ledger.auth.v1";
    private javax.crypto.SecretKey sessionKey;
    private byte[] sessionHeader;
    private javax.crypto.SecretKey vaultWrappingKey(boolean create) throws Exception {
        java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(VAULT_ALIAS))return (javax.crypto.SecretKey)ks.getKey(VAULT_ALIAS,null);
        if(!create)throw new java.security.KeyStoreException("Authentication key unavailable");
        javax.crypto.KeyGenerator gen=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
        gen.init(new android.security.keystore.KeyGenParameterSpec.Builder(VAULT_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setUserAuthenticationRequired(true).setUserAuthenticationValidityDurationSeconds(30).build());
        return gen.generateKey();
    }
    private synchronized void unlockVault() throws Exception {
        if(ledgerVersion()!=3)return;
        byte[] bytes=new android.util.AtomicFile(ledgerFile()).readFully();
        if(bytes.length<89)throw new IOException("Invalid protected ledger");
        javax.crypto.Cipher c=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        c.init(javax.crypto.Cipher.DECRYPT_MODE,vaultWrappingKey(false),new javax.crypto.spec.GCMParameterSpec(128,bytes,1,12));
        byte[] key=c.doFinal(bytes,13,48);
        try {
            if(key.length!=32)throw new IOException("Invalid ledger key");
            sessionKey=new javax.crypto.spec.SecretKeySpec(key,"AES");
            sessionHeader=java.util.Arrays.copyOfRange(bytes,1,61);
        } finally {java.util.Arrays.fill(key,(byte)0);}
    }
    private synchronized void clearVaultSession(){sessionKey=null;sessionHeader=null;}
    private void writeVault(String raw) throws Exception {
        if(sessionKey==null||sessionHeader==null)throw new java.security.KeyStoreException("Unlock Bachat first");
        javax.crypto.Cipher c=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        c.init(javax.crypto.Cipher.ENCRYPT_MODE,sessionKey);
        byte[] iv=c.getIV(), encrypted=c.doFinal(raw.getBytes(StandardCharsets.UTF_8));
        if(iv.length!=12)throw new IOException("Invalid IV");
        android.util.AtomicFile f=new android.util.AtomicFile(ledgerFile());FileOutputStream out=f.startWrite();
        try{out.write(3);out.write(sessionHeader);out.write(iv);out.write(encrypted);f.finishWrite(out);}
        catch(Exception e){f.failWrite(out);throw e;}
    }
    private synchronized void changeVault(boolean enable) throws Exception {
        int version=ledgerVersion();
        if(enable){
            if(version==3)return;
            if(version!=1)throw new IOException("Use standard Keystore and save a ledger first");
            String raw=readLedger();
            javax.crypto.Cipher wrap=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            wrap.init(javax.crypto.Cipher.ENCRYPT_MODE,vaultWrappingKey(true));
            byte[] key=new byte[32];new java.security.SecureRandom().nextBytes(key);
            try{
                byte[] wrapped=wrap.doFinal(key),iv=wrap.getIV();
                if(iv.length!=12||wrapped.length!=48)throw new IOException("Invalid wrapped key");
                sessionKey=new javax.crypto.spec.SecretKeySpec(key,"AES");
                sessionHeader=new byte[60];System.arraycopy(iv,0,sessionHeader,0,12);System.arraycopy(wrapped,0,sessionHeader,12,48);
                if(!lockPrefs().edit().putBoolean("lock",true).commit())throw new IOException("Could not enable lock");
                writeVault(raw);
            }catch(Exception e){clearVaultSession();throw e;}
            finally{java.util.Arrays.fill(key,(byte)0);}
        }else{
            if(version!=3)return;
            String raw=readLedger();writeVersion(raw,1,true);clearVaultSession();
        }
    }
    private synchronized String readLedger() throws Exception {
        return readLedgerFile(ledgerFile());
    }
    private File previousLedger(){return new File(getFilesDir(),"ledger.previous.enc");}
    private String readLedgerFile(File source) throws Exception {
        android.util.AtomicFile atomic=new android.util.AtomicFile(source);
        byte[] bytes;
        try {bytes=atomic.readFully();} catch(FileNotFoundException e){if(source.exists() || new File(source.getPath()+".bak").exists())throw e;return "";}
        if(bytes.length<29 || (bytes[0]!=1&&bytes[0]!=2&&bytes[0]!=3))throw new IOException("Invalid encrypted ledger");
        javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        if(bytes[0]==3){
            if(sessionKey==null||bytes.length<89)throw new java.security.KeyStoreException("Unlock Bachat first");
            cipher.init(javax.crypto.Cipher.DECRYPT_MODE,sessionKey,new javax.crypto.spec.GCMParameterSpec(128,bytes,61,12));
            return new String(cipher.doFinal(bytes,73,bytes.length-73),StandardCharsets.UTF_8);
        }
        cipher.init(javax.crypto.Cipher.DECRYPT_MODE,keyForVersion(bytes[0],false),new javax.crypto.spec.GCMParameterSpec(128,bytes,1,12));
        return new String(cipher.doFinal(bytes,13,bytes.length-13),StandardCharsets.UTF_8);
    }
    private void writeVersion(String raw,int version,boolean create) throws Exception {
        if(raw==null || raw.isEmpty())throw new IOException("Empty ledger");
        javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(javax.crypto.Cipher.ENCRYPT_MODE,keyForVersion(version,create));
        byte[] iv=cipher.getIV();
        if(iv.length!=12)throw new IOException("Invalid IV");
        byte[] encrypted=cipher.doFinal(raw.getBytes(StandardCharsets.UTF_8));
        android.util.AtomicFile file=new android.util.AtomicFile(ledgerFile());
        FileOutputStream out=file.startWrite();
        try {out.write(version);out.write(iv);out.write(encrypted);file.finishWrite(out);}
        catch(Exception e){file.failWrite(out);throw e;}
    }
    private synchronized void writeLedger(String raw) throws Exception {
        int version=ledgerVersion();
        if(version!=0){
            // Verify the current ciphertext before rotating it. Never replace a readable
            // recovery copy with an unreadable ledger.
            readLedger();
            byte[] prior=new android.util.AtomicFile(ledgerFile()).readFully();
            android.util.AtomicFile backup=new android.util.AtomicFile(previousLedger());
            FileOutputStream out=backup.startWrite();
            try{out.write(prior);backup.finishWrite(out);}
            catch(Exception e){backup.failWrite(out);throw e;}
        }
        if(version==3){writeVault(raw);return;}
        writeVersion(raw,version==0?1:version,version==0);
    }
    private synchronized void migrateProtection(boolean strong) throws Exception {
        int old=ledgerVersion(),target=strong?2:1;
        if(old==0)throw new IOException("Save a ledger first");
        if(old==3)throw new IOException("Disable authenticated protection first");
        if(old==target)return;
        String raw=readLedger();
        // Generate and verify the destination key before replacing the atomic file.
        javax.crypto.SecretKey key=keyForVersion(target,true);
        String level=keySecurity(key);
        if(strong && !("StrongBox".equals(level) ||
                (Build.VERSION.SDK_INT<31 && "Hardware backed".equals(level))))
            throw new java.security.KeyStoreException("StrongBox could not be verified");
        writeVersion(raw,target,false);
        if(!raw.equals(readLedger()))throw new IOException("Ledger verification failed");
    }
    private String keySecurity(javax.crypto.SecretKey key) {
        try {
            javax.crypto.SecretKeyFactory f=javax.crypto.SecretKeyFactory.getInstance(key.getAlgorithm(),"AndroidKeyStore");
            android.security.keystore.KeyInfo info=(android.security.keystore.KeyInfo)f.getKeySpec(key,android.security.keystore.KeyInfo.class);
            if(Build.VERSION.SDK_INT>=31){
                int level=info.getSecurityLevel();
                if(level==KeyProperties.SECURITY_LEVEL_STRONGBOX)return "StrongBox";
                if(level==KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT)return "Trusted hardware";
                if(level==KeyProperties.SECURITY_LEVEL_SOFTWARE)return "Software";
                return "Unknown";
            }
            return info.isInsideSecureHardware()?"Hardware backed":"Software";
        }catch(Exception e){return "Unknown";}
    }
    private synchronized String securityStatus() throws Exception {
        int v=ledgerVersion();
        JSONObject o=new JSONObject();
        o.put("version",v);o.put("strongBoxAvailable",Build.VERSION.SDK_INT>=28 && getPackageManager().hasSystemFeature(PackageManager.FEATURE_STRONGBOX_KEYSTORE));
        o.put("key",v==0?"Not created":v==3?keySecurity(vaultWrappingKey(false)):keySecurity(keyForVersion(v,false)));
        o.put("deviceSecure",keyguard().isDeviceSecure());
        o.put("keyAuth",v==3);
        return o.toString();
    }
    public class Bridge {
        @JavascriptInterface public String ledgerPrevious(){
            if(!authorized())return null;
            try{String raw=readLedgerFile(previousLedger());return raw.isEmpty()?null:raw;}catch(Exception e){return null;}
        }
        @JavascriptInterface public boolean recoverPrevious(String expected){
            if(!authorized()||expected==null)return false;
            synchronized(MainActivity.this){
                try{
                    if(!expected.equals(readLedgerFile(previousLedger())))return false;
                    File current=ledgerFile();
                    if(current.exists()){
                        byte[] original=new android.util.AtomicFile(current).readFully();
                        File quarantine=new File(getFilesDir(),"ledger.recovery-original.enc");
                        if(!quarantine.exists()){
                            android.util.AtomicFile q=new android.util.AtomicFile(quarantine);
                            FileOutputStream o=q.startWrite();
                            try{o.write(original);q.finishWrite(o);}catch(Exception e){q.failWrite(o);throw e;}
                        }
                    }
                    byte[] recovered=new android.util.AtomicFile(previousLedger()).readFully();
                    android.util.AtomicFile dest=new android.util.AtomicFile(current);
                    FileOutputStream o=dest.startWrite();
                    try{o.write(recovered);dest.finishWrite(o);}catch(Exception e){dest.failWrite(o);throw e;}
                    return expected.equals(readLedger());
                }catch(Exception e){return false;}
            }
        }
        @JavascriptInterface public boolean recoverFromBackup(String raw){
            if(!authorized()||raw==null||raw.isEmpty())return false;
            synchronized(MainActivity.this){
                try{
                    File current=ledgerFile(),quarantine=new File(getFilesDir(),"ledger.recovery-original.enc");
                    if(current.exists()&&!quarantine.exists()){
                        byte[] original=new android.util.AtomicFile(current).readFully();
                        android.util.AtomicFile q=new android.util.AtomicFile(quarantine);
                        FileOutputStream out=q.startWrite();
                        try{out.write(original);q.finishWrite(out);}catch(Exception e){q.failWrite(out);throw e;}
                    }
                    int version;
                    try{version=ledgerVersion();}catch(Exception invalid){version=1;}
                    if(version==3){
                        if(sessionKey==null)throw new java.security.KeyStoreException("Unlock protected ledger first");
                        writeVault(raw);
                    } else writeVersion(raw,version==2?2:1,true);
                    return raw.equals(readLedger());
                }catch(Exception e){return false;}
            }
        }
        @JavascriptInterface public String ledgerRead(){
            if(!authorized())return null;
            try{return readLedger();}
            catch(Exception e){
                String reason=e instanceof javax.crypto.AEADBadTagException?"authentication_failed":
                    e instanceof java.security.KeyStoreException||e instanceof java.security.UnrecoverableKeyException||
                    e instanceof android.security.keystore.UserNotAuthenticatedException?"key_unavailable":
                    e instanceof IOException?"storage_read":"decrypt_failed";
                recordStorageDiagnostic(reason);
                return null;
            }
        }
        @JavascriptInterface public String storageDiagnostics(){
            if(!authorized())return "{}";
            SharedPreferences d=getSharedPreferences("storage_diagnostics",MODE_PRIVATE);
            JSONObject result=new JSONObject();
            try{result.put("reason",d.getString("reason","none"));result.put("time",d.getLong("time",0));
                result.put("count",d.getInt("count",0));}catch(Exception ignored){}
            if(Build.VERSION.SDK_INT>=30){
                try{
                    android.app.ActivityManager manager=getSystemService(android.app.ActivityManager.class);
                    java.util.List<android.app.ApplicationExitInfo> exits=manager.getHistoricalProcessExitReasons(getPackageName(),0,1);
                    if(!exits.isEmpty()){
                        result.put("exitReason",exits.get(0).getReason());
                        result.put("exitTime",exits.get(0).getTimestamp());
                    }
                }catch(Exception ignored){}
            }
            return result.toString();
        }
        @JavascriptInterface public void validationDiagnostic(){
            if(authorized())recordStorageDiagnostic("validation_failed");
        }

        @JavascriptInterface public boolean ledgerWrite(String raw){if(!authorized())return false;try{writeLedger(raw);return true;}catch(Exception e){return false;}}
        @JavascriptInterface public void changeVaultProtection(boolean enable){
            if(!authorized())return;
            runOnUiThread(()->{if(authorized())authenticate(enable?5:6);});
        }
        @JavascriptInterface public String securityInfo(){if(!authorized())return "{}";try{return securityStatus();}catch(Exception e){return "{}";}}
        @JavascriptInterface public void changeProtection(boolean strong){
            if(!authorized())return;
            runOnUiThread(()->{if(authorized())authenticate(strong?3:4);});
        }
        @JavascriptInterface public boolean privateNotifications(){return lockPrefs().getBoolean("privateNotifications",true);}
        @JavascriptInterface public void setPrivateNotifications(boolean enabled){
            if(authorized())lockPrefs().edit().putBoolean("privateNotifications",enabled).apply();
        }
        @JavascriptInterface public String startRoute(){return route();}
        @JavascriptInterface public String appVersion(){
            try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
            catch(Exception e){return "Unknown";}
        }
        @JavascriptInterface public void touchFeedback(){
            runOnUiThread(()->{
                if(authorized() && web!=null && web.hasWindowFocus())
                    web.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY);
            });
        }
        @JavascriptInterface public void theme(String mode){runOnUiThread(()->setThemeMode(mode));}
        @JavascriptInterface public String systemColor(){
            if(Build.VERSION.SDK_INT<31)return "";
            return String.format(java.util.Locale.ROOT,"#%06X",getColor(android.R.color.system_accent1_300)&0xFFFFFF);
        }
        @JavascriptInterface public String launcherStyle(){
            return lockPrefs().getString("iconStyle","Classic");
        }
        @JavascriptInterface public void changeLauncher(String style){
            if(!authorized()||!("Classic".equals(style)||"Pearl".equals(style)||"Midnight".equals(style)))return;
            runOnUiThread(()->{
                if(!authorized()||style.equals(launcherStyle()))return;
                PackageManager pm=getPackageManager();
                String prefix=getPackageName()+".Bachat";
                try{
                    pm.setComponentEnabledSetting(new android.content.ComponentName(MainActivity.this,prefix+style),
                            PackageManager.COMPONENT_ENABLED_STATE_ENABLED,PackageManager.DONT_KILL_APP);
                    for(String other:new String[]{"Classic","Pearl","Midnight"})if(!other.equals(style))
                        pm.setComponentEnabledSetting(new android.content.ComponentName(MainActivity.this,prefix+other),
                                PackageManager.COMPONENT_ENABLED_STATE_DISABLED,PackageManager.DONT_KILL_APP);
                    lockPrefs().edit().putString("iconStyle",style).apply();
                }catch(RuntimeException e){
                    Toast.makeText(MainActivity.this,"Could not change app icon",Toast.LENGTH_SHORT).show();
                }
            });
        }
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
        @JavascriptInterface public void appLock(boolean enable){runOnUiThread(()->{
            try{if(!enable && ledgerVersion()==3){callback("lockNotice",JSONObject.quote("Disable authenticated ledger protection first."));return;}}
            catch(Exception e){return;}
            authenticate(enable?1:2);
        });}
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
            runOnUiThread(() -> observeInbox(enabled && authorized() && receiveGranted() && smsGranted()));
        }
        @JavascriptInterface public boolean consumeLive(){return livePrefs().getLong("pending",0)>0;}
        @JavascriptInterface public void acknowledgeInbox(long started){
            if (!authorized()) return;
            synchronized (SmsReceiver.class) {
                if (livePrefs().getLong("pending",0) <= started)
                    livePrefs().edit().remove("pending").apply();
            }
        }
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
                        boolean candidate = SMS_INR.matcher(lower).find()
                                || (SMS_BALANCE.matcher(lower).find() && SMS_ACCOUNT.matcher(lower).find()
                                    && !SMS_FOREIGN.matcher(lower).find());
                        if(candidate && !SMS_SECRET.matcher(lower).find()){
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
            try {
                if(lockOn() || lockPrefs().getBoolean("privateNotifications",true)){
                    JSONArray jobs=new JSONArray(data);
                    for(int i=0;i<jobs.length();i++){
                        JSONObject job=jobs.getJSONObject(i);
                        job.put("title","Bachat reminder");job.put("message","Payment reminder · open Bachat");
                    }
                    data=jobs.toString();
                }
                ReminderScheduler.replace(getApplicationContext(),data);
            }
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
                try{if(ledgerVersion()==3)unlockVault();}
                catch(Exception e){unlocked=false;setCover(true);callback("lockNotice",JSONObject.quote("Could not unlock the protected ledger. Try again."));return;}
                if(lockRequest==5||lockRequest==6){
                    try{changeVault(lockRequest==5);callback("protectionResult","true");}
                    catch(Exception e){callback("protectionResult","false");}
                }
                if(lockRequest==3||lockRequest==4){
                    boolean strong=lockRequest==3;
                    // Keep the existing key and file if generation or encryption fails.
                    new Thread(()->{
                        try{migrateProtection(strong);callback("protectionResult","true");}
                        catch(Exception e){callback("protectionResult","false");}
                    }).start();
                }
                if(lockRequest==1||lockRequest==2)lockPrefs().edit().putBoolean("lock",lockRequest==1).commit();
                unlocked=true;
                applySecurity();setCover(false);loadApp();updateLockWidget();
                if(lockOn())((android.app.NotificationManager)getSystemService(NOTIFICATION_SERVICE)).cancel("BachatDaily".hashCode());
                if(lockRequest==1||lockRequest==2)callback("lockChanged",String.valueOf(lockOn()));callback("nativeResume","null");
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
