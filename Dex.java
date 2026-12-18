package app.hippo.pocketreader;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import android.webkit.WebResourceResponse;
import org.json.JSONObject;

final class Dex {
 private static final ExecutorService reports=Executors.newSingleThreadExecutor();
 private static HttpURLConnection connect(String url)throws Exception {
  HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
  c.setInstanceFollowRedirects(false);c.setUseCaches(false);
  c.setRequestProperty("User-Agent","Hippo/0.3 (https://github.com/karllimjuco/Hippo)");
  c.setConnectTimeout(12000);c.setReadTimeout(24000);return c;
 }
 private static void report(String url,boolean success,boolean cached,int bytes,long duration){
  reports.execute(()->{
   try{
    JSONObject info=new JSONObject().put("url",url).put("success",success).put("cached",cached).put("bytes",bytes).put("duration",duration);
    HttpURLConnection c=connect("https://api.mangadex.network/report");
    c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
    try(OutputStream out=c.getOutputStream()){out.write(info.toString().getBytes("UTF-8"));}
    c.getResponseCode();c.disconnect();
   }catch(Exception ignored){}
  });
 }
 static WebResourceResponse get(String url){
  boolean image=false,ok=false,cached=false;
  int status=502;long start=System.currentTimeMillis();
  ByteArrayOutputStream out=new ByteArrayOutputStream();
  try{
   URI u=new URI(url);
   String host=u.getHost(),p=u.getPath();
   if(!"https".equals(u.getScheme())||host==null||u.getUserInfo()!=null||u.getPort()!=-1||p.contains("..")||p.contains("\\"))throw new IOException();
   image=host.matches("[a-z0-9-]+\\.mangadex\\.network")&&p.matches("/([A-Za-z0-9_-]+/)*data(-saver)?/[A-Za-z0-9_-]+/[A-Za-z0-9_.-]+");
   boolean api=host.equals("api.mangadex.org")&&p.matches("/(manga|manga/[a-f0-9-]+/feed|at-home/server/[a-f0-9-]+)");
   boolean cover=host.equals("uploads.mangadex.org")&&p.matches("/covers/[a-f0-9-]+/[A-Za-z0-9_.-]+");
   if(!api&&!cover&&!image)throw new IOException();
   HttpURLConnection c=connect(url);
   try{
    int code=c.getResponseCode();
    if(code!=200){if(code>=400&&code<=599)status=code;throw new IOException();}
    cached=String.valueOf(c.getHeaderField("X-Cache")).startsWith("HIT");
    String mime=String.valueOf(c.getContentType()).split(";")[0];
    if(api?!mime.equals("application/json"):!mime.matches("image/(jpeg|png|webp|gif|avif)"))throw new IOException();
    try(InputStream in=c.getInputStream()){
     byte[] buf=new byte[16384];int n;
     while((n=in.read(buf))!=-1){if(out.size()+n>24000000)throw new IOException();out.write(buf,0,n);}
    }
    ok=true;
    return new WebResourceResponse(mime,api?"UTF-8":null,200,"OK",Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(out.toByteArray()));
   }finally{c.disconnect();}
  }catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",status,"Unavailable",null,new ByteArrayInputStream(new byte[0]));}
  finally{if(image)report(url,ok,cached,out.size(),System.currentTimeMillis()-start);}
 }
}
