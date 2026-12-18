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
 public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);setContentView(web);
  web.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){return !ORIGIN.equals(r.getUrl().toString());}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String url=r.getUrl().toString();if(!url.startsWith(ORIGIN))return null;
    if(url.startsWith(ORIGIN+"dex?")&&!r.isForMainFrame()&&"GET".equals(r.getMethod()))return Dex.get(r.getUrl().getQueryParameter("url"));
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
  web.addJavascriptInterface(new Object(){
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




