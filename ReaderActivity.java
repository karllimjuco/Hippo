package app.hippo.pocketreader;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;
public class ReaderActivity extends Activity {
 WebView web; ValueCallback<Uri[]> callback; byte[] pending;
 static final String ORIGIN="https://hippo.invalid/";
volatile Uri incoming; boolean volume=false,ready=false; String event=""; android.content.SharedPreferences prefs;
 private File staging(){return new File(getCacheDir(),"snapshot.tmp");}
 private void sendEvent(String name,String data){
  web.post(()->web.evaluateJavascript("window.hippoEvent?.("+org.json.JSONObject.quote(name)+","+org.json.JSONObject.quote(data)+")",null));
 }
 private void pickCloud(){
  Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
  i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
  startActivityForResult(i,13);
 }
 private void saveTo(Uri target,boolean link,boolean replace){
  new Thread(()->{
   try{
    if(replace){
     try(InputStream in=getContentResolver().openInputStream(target)){
      for(byte c:"HIPPO1".getBytes("UTF-8"))if(in.read()!=c)throw new IOException();
     }
    }
    try(InputStream in=new FileInputStream(staging());OutputStream out=getContentResolver().openOutputStream(target,"wt")){
     byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))>0)out.write(buffer,0,n);
    }
    if(link)prefs.edit().putString("cloud",target.toString()).apply();
    sendEvent("status","Encrypted backup saved");
   }catch(Exception e){sendEvent("status","Could not save. Choose a writable document provider.");}
  }).start();
 }
 private WebResourceResponse fileResponse(Uri u){
  try{if(u!=null&&"content".equals(u.getScheme()))return new WebResourceResponse("application/octet-stream",null,200,"OK",Collections.singletonMap("Cache-Control","no-store"),getContentResolver().openInputStream(u));}catch(Exception ignored){}
  return new WebResourceResponse("text/plain","UTF-8",404,"Unavailable",null,null);
 }
 private void receive(Intent i){
  String action=i.getAction();
  if((getPackageName()+".RESUME").equals(action)){sendEvent("resume","");return;}
  if(!Intent.ACTION_SEND.equals(action))return;
  Object extra=i.getParcelableExtra(Intent.EXTRA_STREAM);
  if(extra instanceof Uri&&"content".equals(((Uri)extra).getScheme())){
   Uri u=(Uri)extra;
   if(checkUriPermission(u,android.os.Process.myPid(),android.os.Process.myUid(),Intent.FLAG_GRANT_READ_URI_PERMISSION)!=android.content.pm.PackageManager.PERMISSION_GRANTED)return;
   incoming=u;
   String name=u.getLastPathSegment();
   try(android.database.Cursor c=getContentResolver().query(u,new String[]{android.provider.OpenableColumns.DISPLAY_NAME},null,null,null)){
    if(c!=null&&c.moveToFirst())name=c.getString(0);
   }catch(Exception ignored){}
   sendEvent("file",name==null?"Shared document":name);
  }else{
   String text=i.getStringExtra(Intent.EXTRA_TEXT);if(text!=null)sendEvent("link",text);
  }
 }
 protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);if(ready)receive(i);}
 public boolean dispatchKeyEvent(KeyEvent e){
  int k=e.getKeyCode();
  if(volume&&(k==KeyEvent.KEYCODE_VOLUME_UP||k==KeyEvent.KEYCODE_VOLUME_DOWN)){
   if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0)sendEvent("turn",k==KeyEvent.KEYCODE_VOLUME_DOWN?"1":"-1");
   return true;
  }
  return super.dispatchKeyEvent(e);
 }
 class Extras {
  @JavascriptInterface public void ready(){web.post(()->{ready=true;receive(getIntent());setIntent(new Intent());});}
  @JavascriptInterface public void volume(boolean enabled){web.post(()->volume=enabled);}
  @JavascriptInterface public void widget(String label){
   if(label.equals(prefs.getString("current","")))return;
   prefs.edit().putString("current",label).apply();web.post(()->HippoWidget.refreshAll(ReaderActivity.this));
  }
  @JavascriptInterface public void share(String text){web.post(()->startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"Share Hippo Wrapped")));}
  @JavascriptInterface public boolean linked(){return prefs.contains("cloud");}
  @JavascriptInterface public void unlink(){prefs.edit().remove("cloud").apply();}
  @JavascriptInterface public void link(){web.post(()->pickCloud());}
  @JavascriptInterface public void beginBackup(){try{new FileOutputStream(staging(),false).close();}catch(Exception ignored){}}
  @JavascriptInterface public boolean appendBackup(String chunk){
   try(OutputStream out=new FileOutputStream(staging(),true)){out.write(android.util.Base64.decode(chunk,0));return true;}catch(Exception e){return false;}
  }
  @JavascriptInterface public void finishBackup(String mode){
   web.post(()->{
    if("push".equals(mode)&&linked()){saveTo(Uri.parse(prefs.getString("cloud","")),false,true);return;}
    Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,"Hippo-"+System.currentTimeMillis()+".hippo");
    startActivityForResult(intent,"create".equals(mode)?14:12);
   });
  }
 }

 public void onCreate(Bundle state){
  super.onCreate(state);prefs=getSharedPreferences("hippo",0);
  web=new WebView(this);setContentView(web);
  web.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){return !ORIGIN.equals(r.getUrl().toString());}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String url=r.getUrl().toString();if(!url.startsWith(ORIGIN))return null;
    if(url.startsWith(ORIGIN+"dex?")&&!r.isForMainFrame()&&"GET".equals(r.getMethod()))return Dex.get(r.getUrl().getQueryParameter("url"));
    if(!r.isForMainFrame()&&url.equals(ORIGIN+"incoming"))return fileResponse(incoming);
    if(!r.isForMainFrame()&&url.equals(ORIGIN+"cloud"))return fileResponse(Uri.parse(prefs.getString("cloud","")));
    String p=r.getUrl().getPath().substring(1);if(p.isEmpty())p="index.html";
    String mime=p.endsWith(".png")?"image/png":p.endsWith(".js")||p.endsWith(".mjs")?"application/javascript":p.endsWith(".css")?"text/css":p.endsWith(".html")?"text/html":p.endsWith(".woff2")?"font/woff2":p.endsWith(".txt")?"text/plain":"application/octet-stream";
    try{return new WebResourceResponse(mime,mime.startsWith("text/")?"UTF-8":null,getAssets().open(p));}catch(IOException ex){return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null);}
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(callback!=null)callback.onReceiveValue(null);callback=cb;
    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
    startActivityForResult(pick,10);return true;
   }
  });
  web.addJavascriptInterface(new Extras(){
   @JavascriptInterface public void keepAwake(boolean on){web.post(()->web.setKeepScreenOn(on));}
   @JavascriptInterface public void pulse(){web.post(()->web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK));}
   @JavascriptInterface public void exportBook(String encoded){
    if(encoded.length()>48000000)return;
    pending=android.util.Base64.decode(encoded,0);
    web.post(()->startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/epub+zip").putExtra(Intent.EXTRA_TITLE,"Hippo.epub"),11));
   }
  },"HippoNative");
  web.loadUrl(ORIGIN);
 }
 protected void onActivityResult(int request,int result,Intent intent){
  super.onActivityResult(request,result,intent);
  if(request>=12&&request<=14&&result==RESULT_OK&&intent!=null&&intent.getData()!=null){
   Uri dest=intent.getData();
   if(request==13||request==14)try{
    getContentResolver().takePersistableUriPermission(dest,intent.getFlags()&(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION));
   }catch(Exception ex){sendEvent("status","This provider does not support linked documents. Use a local backup instead.");return;}
   if(request==13){prefs.edit().putString("cloud",dest.toString()).apply();sendEvent("status","Linked. Use Pull to review the saved snapshot.");}
   else saveTo(dest,request==14,false);
  }
  if(request==10&&callback!=null){
   ArrayList<Uri> files=new ArrayList<>();
   if(result==RESULT_OK&&intent!=null){
    ClipData clips=intent.getClipData();if(clips!=null){for(int i=0;i<clips.getItemCount();i++)files.add(clips.getItemAt(i).getUri());}else if(intent.getData()!=null)files.add(intent.getData());
   }
   callback.onReceiveValue(files.isEmpty()?null:files.toArray(new Uri[0]));callback=null;
  }
  if(request==11&&pending!=null){if(result==RESULT_OK&&intent!=null)try(OutputStream out=getContentResolver().openOutputStream(intent.getData())){out.write(pending);}catch(Exception err){Toast.makeText(this,"Save failed",Toast.LENGTH_SHORT).show();}pending=null;}
 }
 public void onBackPressed(){web.evaluateJavascript("window.hippoBack && window.hippoBack()",value->{if(!"true".equals(value))moveTaskToBack(true);});}
 protected void onPause(){web.setKeepScreenOn(false);web.evaluateJavascript("window.hippoPause?.()",null);web.onPause();super.onPause();}
 protected void onResume(){super.onResume();web.onResume();}
}




