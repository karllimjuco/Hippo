package app.hippo.pocketreader;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
public class HippoWidget extends AppWidgetProvider {
 public void onUpdate(Context c,AppWidgetManager m,int[] ids){for(int id:ids)refresh(c,m,id);}
 public static void refreshAll(Context c){
  AppWidgetManager m=AppWidgetManager.getInstance(c);
  for(int id:m.getAppWidgetIds(new ComponentName(c,HippoWidget.class)))refresh(c,m,id);
 }
 static void refresh(Context c,AppWidgetManager m,int id){
  String pkg=c.getPackageName();
  RemoteViews v=new RemoteViews(pkg,c.getResources().getIdentifier("resume","layout",pkg));
  Intent open=new Intent(c,ReaderActivity.class).setAction(pkg+".RESUME").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
  v.setTextViewText(c.getResources().getIdentifier("current","id",pkg),c.getSharedPreferences("hippo",0).getString("current","Open your library"));
  v.setOnClickPendingIntent(c.getResources().getIdentifier("resumeBox","id",pkg),PendingIntent.getActivity(c,1,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));m.updateAppWidget(id,v);
 }
}
