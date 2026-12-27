package ua.quickstart.tv;

import android.app.Activity;
import android.content.*;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.concurrent.*;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final int PERMISSION = 71, INSTALL = 72;
    private static final String LOCAL = "file:///android_asset/";
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private WebView view;
    private boolean active, loaded, busy, left;
    private int external = -1, requested = -1, pending = -1;
    private String delayed;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        immersive();
        view = new WebView(this);
        view.setBackgroundColor(Color.rgb(13,12,14));
        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setBlockNetworkLoads(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setTextZoom(100);
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){return true;}
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url){return true;}
            @Override public void onPageFinished(WebView v, String url) {
                if ((LOCAL+"index.html").equals(url) && !loaded) {
                    loaded=true;
                    signal("boot");
                }
            }
        });
        view.addJavascriptInterface(new Commands(),"Device");
        setContentView(view);
        view.loadUrl(LOCAL+"index.html");
    }
    private void immersive(){
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            |View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean focus){
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }
    private boolean installed(int id) {
        try { getPackageManager().getPackageInfo(Sources.IDS[id],0); return true; }
        catch(PackageManager.NameNotFoundException no) { return false; }
    }
    private boolean found(int id) {
        if (id==Sources.LITE) return installed(Sources.LAMPA_TV) || installed(Sources.LITE);
        if (id==Sources.MATRIX) return installed(Sources.MATRIX) || installed(Sources.SILO);
        return installed(id);
    }
    private void js(String line){
        if (loaded && view!=null && !isFinishing()) view.evaluateJavascript(line,null);
    }
    private void signal(String event) {
        if (!active) { delayed=event; return; }
        js("window.receive("+JSONObject.quote(event)+",["+installed(Sources.LITE)+","+installed(Sources.MATRIX)+","+installed(Sources.SILO)+","+installed(Sources.LAMPA_TV)+"])");
    }
    @Override protected void onResume(){
        super.onResume();
        active=true;
        if (left && external!=-1) {
            int app=external;
            external=-1; left=false;
            signal(app==0 ? "lampaBack":"serverBack");
        } else if (delayed!=null) {
            String event=delayed; delayed=null; signal(event);
        } else if (pending>=0) {
            int app=pending; pending=-1; install(app);
        } else if (loaded && !busy && requested<0) signal("refresh");
    }
    @Override protected void onPause(){
        active=false;
        if (external!=-1) left=true;
        super.onPause();
    }
    @Override public void onDestroy(){
        worker.shutdownNow();
        loaded=false;
        if(view!=null){
            view.removeJavascriptInterface("Device");
            view.destroy(); view=null;
        }
        super.onDestroy();
    }
    @Override public void onBackPressed(){
        if (!loaded) finish(); else js("window.remote('back')");
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if(!loaded) return super.dispatchKeyEvent(e);
        String code;
        switch(e.getKeyCode()){
            case KeyEvent.KEYCODE_DPAD_UP: case KeyEvent.KEYCODE_DPAD_LEFT: code="prev"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: case KeyEvent.KEYCODE_DPAD_RIGHT: code="next"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER: case KeyEvent.KEYCODE_BUTTON_A: code="ok"; break;
            case KeyEvent.KEYCODE_BACK: case KeyEvent.KEYCODE_BUTTON_B: code="back"; break;
            default:return super.dispatchKeyEvent(e);
        }
        if(e.getAction()==KeyEvent.ACTION_DOWN && (e.getRepeatCount()==0 ||
            code.equals("next") || code.equals("prev"))) js("window.remote('"+code+"')");
        return true;
    }
    private final class Commands {
        @JavascriptInterface public void action(final String what){
            runOnUiThread(()->{
                if(!active || !loaded || isFinishing() || isDestroyed()) return;
                if("exit".equals(what)) {finish(); return;}
                if(busy || requested!=-1 || external!=-1) return;
                if("install0".equals(what)) install(0);
                else if("install1".equals(what)) install(1);
                else if("probe".equals(what)) probe();
                else if("torr".equals(what)) open(1,false);
                else if("lampa".equals(what)) open(Sources.LITE,false);
                else if("wizard".equals(what)) open(Sources.LITE,true);
                else if("lampaTV".equals(what)) open(Sources.LAMPA_TV,false);
                else if("wizardTV".equals(what)) open(Sources.LAMPA_TV,true);
            });
        }
    }
    private void open(int id, boolean copy){
        int app = id==Sources.MATRIX && !installed(Sources.MATRIX) ? Sources.SILO : id;
        try {
            if(!installed(app)) {signal("unavailable");return;}
            String pkg=Sources.IDS[app];
            Intent i=getPackageManager().getLeanbackLaunchIntentForPackage(pkg);
            if (i==null) i=getPackageManager().getLaunchIntentForPackage(pkg);
            if (i==null) {signal("unavailable"); return;}
            if(copy) {
                ClipboardManager cb=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                cb.setPrimaryClip(ClipData.newPlainText("QuickStart TV",Sources.WIZARD));
            }
            external=(id==Sources.LAMPA_TV ? Sources.LITE : id); left=false; startActivity(i);
        } catch(RuntimeException e) {external=-1; signal("unavailable");}
    }
    private void probe(){
        busy=true;
        worker.execute(()->{
            String result;
            try { result=Sources.probe(); } catch(RuntimeException e){ result="offline"; }
            final String code=result;
            runOnUiThread(()->{busy=false; if (!isDestroyed()) signal(code);});
        });
    }
    private void install(final int id){
        if(found(id)){ signal("present"); return; }
        if(!getPackageManager().canRequestPackageInstalls()){
            try {
                requested=id;
                startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:"+getPackageName())),PERMISSION);
            } catch(RuntimeException e) { requested=-1; signal("permission"); }
            return;
        }
        busy=true;
        signal("downloading");
        worker.execute(()->{
            File tmp=null;
            try{
                tmp=File.createTempFile("checked-", ".apk",getCacheDir());
                Sources.fetch(id,tmp,p->runOnUiThread(()->{
                    if(busy && active) js("window.progress("+p+")");
                }));
                PackageInfo archive=getPackageManager().getPackageArchiveInfo(tmp.getAbsolutePath(),0);
                if (archive==null || !Sources.IDS[id].equals(archive.packageName)) throw new SecurityException();
                final File f=tmp;
                runOnUiThread(()->prompt(id,f));
            } catch(Exception e) {
                if(tmp!=null) tmp.delete();
                String code=e instanceof SecurityException ? "mismatch":"network";
                runOnUiThread(()->{busy=false; if(!isDestroyed()) signal(code);});
            }
        });
    }
    private void prompt(int id,File tmp){
        busy=false;
        if(!active || isDestroyed() || isFinishing()){tmp.delete(); if(!isDestroyed()) signal("interrupted"); return;}
        if(found(id)){ tmp.delete(); signal("present"); return; }
        if(!tmp.renameTo(PreviewFile.file(this))){tmp.delete(); signal("space");return;}
        try{
            Intent i=new Intent(Intent.ACTION_INSTALL_PACKAGE).setDataAndType(PreviewFile.URI, PreviewFile.TYPE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.putExtra(Intent.EXTRA_RETURN_RESULT,true);
            requested=id;
            startActivityForResult(i,INSTALL);
        }catch(RuntimeException e) {requested=-1; cleanup(); signal("installer");}
    }
    private void cleanup(){
        revokeUriPermission(PreviewFile.URI,Intent.FLAG_GRANT_READ_URI_PERMISSION);
        PreviewFile.file(this).delete();
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        int id=requested;
        requested=-1;
        if(id<0) return;
        if(request==PERMISSION){
            if(!getPackageManager().canRequestPackageInstalls()) signal("permission");
            else if(active) install(id); else pending=id;
        }else if(request==INSTALL){
            cleanup();
            signal(found(id)?"installed":"cancelled");
        }
    }
}
