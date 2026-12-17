package com.asuncion.galaxybigbang;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.Gravity;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import androidx.webkit.WebViewAssetLoader;
import java.io.IOException;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 4102;
    private static final int SAVE_MP4_REQUEST = 4103;
    private static final String OFFLINE_URL = "https://appassets.androidplatform.net/assets/index.html";
    private static final String ONLINE_URL = "https://philipasuncion6-tech.github.io/Standalone-Galaxy-Big-Bang-Animation-and-MP4-Studio/";
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private WebViewAssetLoader assetLoader;
    private OutputStream mp4OutputStream;
    private boolean onlineMode = false;

    private final class AndroidBridge {
        @JavascriptInterface
        public void requestMp4Save(String fileName) {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("video/mp4");
                intent.putExtra(Intent.EXTRA_TITLE, fileName);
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
                if (mp4OutputStream == null) return false;
                byte[] bytes = Base64.decode(encodedChunk, Base64.DEFAULT);
                mp4OutputStream.write(bytes);
                return true;
            } catch (Exception e) {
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
            final boolean result = success;
            notifyJavascript("window.onAndroidMp4SaveFinished(" + result + ")");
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

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xFF070817);

        LinearLayout toolbar = new LinearLayout(this);
        toolbar.setOrientation(LinearLayout.HORIZONTAL);
        toolbar.setGravity(Gravity.CENTER);
        toolbar.setPadding(8, 6, 8, 6);
        toolbar.setBackgroundColor(0xFF11132A);

        Button offlineButton = new Button(this);
        offlineButton.setText("OFFLINE STUDIO");
        Button onlineButton = new Button(this);
        onlineButton.setText("ONLINE STUDIO");
        toolbar.addView(offlineButton, new LinearLayout.LayoutParams(0, 48, 1));
        toolbar.addView(onlineButton, new LinearLayout.LayoutParams(0, 48, 1));
        root.addView(toolbar, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        webView = new WebView(this);
        root.addView(webView, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));
        setContentView(root);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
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

        offlineButton.setOnClickListener(v -> loadOffline());
        onlineButton.setOnClickListener(v -> loadOnline());
        if (savedInstanceState == null) {
            loadOffline();
        } else {
            onlineMode = savedInstanceState.getBoolean("onlineMode", false);
            webView.restoreState(savedInstanceState);
        }
    }

    private void loadOffline() {
        onlineMode = false;
        webView.loadUrl(OFFLINE_URL);
    }

    private void loadOnline() {
        onlineMode = true;
        webView.loadUrl(ONLINE_URL);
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
                } catch (IOException e) {
                    closeMp4Stream();
                    notifyJavascript("window.onAndroidMp4SaveReady(false)");
                }
            } else {
                notifyJavascript("window.onAndroidMp4SaveReady(false)");
            }
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        outState.putBoolean("onlineMode", onlineMode);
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