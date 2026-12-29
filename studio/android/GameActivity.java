package io.itch.barqleap.preview;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.graphics.Color;
import android.view.WindowInsets;
import android.view.View;
import android.webkit.*;
import java.io.*;
import java.util.Collections;

public final class GameActivity extends Activity {
    private WebView game;
    private static final String HOST = "appassets.androidplatform.net";
    private static final String DONATE = "https://hamdoboariqledupst.itch.io/barq-leap/donate";
    private static String mime(String path) {
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }
    private WebResourceResponse notFound(){
        return new WebResourceResponse("text/plain", "UTF-8",404,"Not Found",
                Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    private class Assets extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri=request.getUrl();
            String path=uri.getPath();
            if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) ||
                    path==null || !path.matches("/(art/)?[a-zA-Z0-9._-]+") || path.contains("..")) return notFound();
            try {
                String type=mime(path);
                return new WebResourceResponse(type,type.startsWith("text/")||type.startsWith("application/")?"UTF-8":null,
                        getAssets().open(path.substring(1)));
            } catch (IOException missing) { return notFound(); }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri uri=r.getUrl();
            if (!r.isForMainFrame()) return true;
            try {
                if (DONATE.equals(uri.toString()) && r.hasGesture())
                    startActivity(new Intent(Intent.ACTION_VIEW,uri));
                if ("barqshare".equals(uri.getScheme()) && "invite".equals(uri.getHost()) && r.hasGesture()) {
                    String text=uri.getQueryParameter("text");
                    if(text!=null && text.length()<600 && text.contains("https://barq-leap.authenticcalf32.chatgpt.site/"))
                        startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain")
                                .putExtra(Intent.EXTRA_TEXT,text),null));
                }
            }catch(ActivityNotFoundException ignored){}
            return true;
        }
    }
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        game=new WebView(this);
        game.setBackgroundColor(Color.rgb(108,193,255));
        game.setOnApplyWindowInsetsListener((view,insets)->{
            if(android.os.Build.VERSION.SDK_INT>=30){
                android.graphics.Insets edge=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                view.setPadding(edge.left,edge.top,edge.right,edge.bottom);
            }
            return insets;
        });
        WebSettings settings=game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebViewClient(new Assets());
        setContentView(game);
        game.loadUrl("https://"+HOST+"/index.html");
    }
    @Override protected void onPause(){
        game.evaluateJavascript("if(typeof pause==='function')pause()",null);
        game.onPause();
        super.onPause();
    }
    @Override protected void onResume(){super.onResume();game.onResume();}
    @Override protected void onDestroy(){game.destroy();super.onDestroy();}
}
