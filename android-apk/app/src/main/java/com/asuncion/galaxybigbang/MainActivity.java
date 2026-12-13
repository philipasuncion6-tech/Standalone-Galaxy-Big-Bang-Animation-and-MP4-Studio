package com.asuncion.galaxybigbang;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 4102;
    private static final int SAVE_MP4_REQUEST = 4103;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private OutputStream mp4OutputStream;

    private final class AndroidBridge {
        @JavascriptInterface
        public void requestMp4Save(String fileName) {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("video/mp4");
                intent.putExtra(Intent.EXTRA_TITLE,
                        (fileName == null || fileName.trim().isEmpty())
                                ? "Galaxy-Big-Bang-Love-Note.mp4" : fileName);
                try {
                    startActivityForResult(intent, SAVE_MP4_REQUEST);
                } catch (Exception e) {
                    notifyJavascript("window.onAndroidMp4SaveReady(false)");
                }
            });
        }

        @JavascriptInterface
        public synchronized boolean writeMp4Chunk(String encodedChunk) {
            try {
                if (mp4OutputStream == null || encodedChunk == null) return false;
                byte[] bytes = Base64.decode(encodedChunk, Base64.DEFAULT);
                mp4OutputStream.write(bytes);
                return true;
            } catch (Exception e) {
                closeMp4Stream();
                return false;
            }
        }

        @JavascriptInterface
        public synchronized void finishMp4Save() {
            boolean success = false;
            try {
                if (mp4OutputStream != null) {
                    mp4OutputStream.flush();
                    mp4OutputStream.close();
                    mp4OutputStream = null;
                    success = true;
                }
            } catch (IOException e) {
                closeMp4Stream();
            }
            notifyJavascript("window.onAndroidMp4SaveFinished(" + success + ")");
        }

        @JavascriptInterface
        public synchronized void cancelMp4Save() {
            closeMp4Stream();
        }
    }

    private void closeMp4Stream() {
        try {
            if (mp4OutputStream != null) mp4OutputStream.close();
        } catch (IOException ignored) {
        }
        mp4OutputStream = null;
    }

    private void notifyJavascript(String script) {
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private void installMp4SaveHook() {
        String script =
                "(function(){if(window.__galaxyAndroidSaveHook)return;" +
                "window.__galaxyAndroidSaveHook=true;" +
                "window.__galaxyPendingMp4=null;" +
                "window.onAndroidMp4SaveReady=function(ok){" +
                "var p=window.__galaxyPendingMp4;if(!p)return;" +
                "if(!ok){p.status('MP4 save cancelled or could not be opened.');window.__galaxyPendingMp4=null;return;}" +
                "p.blob.arrayBuffer().then(function(buf){" +
                "var bytes=new Uint8Array(buf),step=192*1024;" +
                "for(var i=0;i<bytes.length;i+=step){" +
                "var part=bytes.subarray(i,Math.min(i+step,bytes.length)),bin='';" +
                "for(var j=0;j<part.length;j++)bin+=String.fromCharCode(part[j]);" +
                "if(!window.AndroidBridge.writeMp4Chunk(btoa(bin)))throw new Error('Android could not write MP4 data.');" +
                "}" +
                "window.AndroidBridge.finishMp4Save();" +
                "}).catch(function(e){window.AndroidBridge.cancelMp4Save();" +
                "p.status('MP4 SAVE ERROR: '+(e.message||e));window.__galaxyPendingMp4=null;});" +
                "};" +
                "window.onAndroidMp4SaveFinished=function(ok){" +
                "var p=window.__galaxyPendingMp4;if(!p)return;" +
                "p.status(ok?'MP4 saved successfully. Check your selected folder.':'MP4 SAVE ERROR: File could not be completed.');" +
                "window.__galaxyPendingMp4=null;" +
                "};" +
                "document.addEventListener('click',function(ev){" +
                "var a=ev.target&&ev.target.closest?ev.target.closest('a[download]'):null;" +
                "if(!a||!a.href||a.href.indexOf('blob:')!==0)return;" +
                "ev.preventDefault();ev.stopImmediatePropagation();" +
                "var status=document.getElementById('status')||document.querySelector('[role=status]');" +
                "var setStatus=function(t){if(status)status.textContent=t;};" +
                "fetch(a.href).then(function(r){return r.blob();}).then(function(blob){" +
                "window.__galaxyPendingMp4={blob:blob,status:setStatus};" +
                "setStatus('Choose where to save your Galaxy MP4...');" +
                "window.AndroidBridge.requestMp4Save(a.download||'Galaxy-Big-Bang-Love-Note.mp4');" +
                "}).catch(function(e){setStatus('MP4 SAVE ERROR: '+(e.message||e));});" +
                "},true);" +
                "})();";
        webView.evaluateJavascript(script, null);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                installMp4SaveHook();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;

                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,
                        params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);

                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                } catch (Exception e) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState == null) {
            webView.loadUrl("https://philipasuncion6-tech.github.io/Standalone-Galaxy-Big-Bang-Animation-and-MP4-Studio/");
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
            return;
        }
        if (requestCode == SAVE_MP4_REQUEST) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                try {
                    closeMp4Stream();
                    mp4OutputStream = getContentResolver().openOutputStream(data.getData(), "w");
                    notifyJavascript("window.onAndroidMp4SaveReady(" + (mp4OutputStream != null) + ")");
                } catch (Exception e) {
                    closeMp4Stream();
                    notifyJavascript("window.onAndroidMp4SaveReady(false)");
                }
            } else {
                closeMp4Stream();
                notifyJavascript("window.onAndroidMp4SaveReady(false)");
            }
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) filePathCallback.onReceiveValue(null);
        closeMp4Stream();
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
        }
        super.onDestroy();
    }
}
