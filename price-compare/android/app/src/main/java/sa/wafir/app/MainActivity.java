package sa.wafir.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int PICK = 7;
    private WebView web;
    private ValueCallback<Uri[]> fileCb;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        web.addJavascriptInterface(new Bridge(), "Android");
        if (readerOn()) web.setImportantForAccessibility(android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView v, String url) {
                pushState(true);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                openUri(u);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i("WAFIR", m.message());
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    startActivityForResult(p.createIntent(), PICK);
                } catch (Exception e) {
                    fileCb = null;
                    return false;
                }
                return true;
            }
        });
        final String autoItems = getIntent().getStringExtra("autoitems");
        if (autoItems != null) { // used by the automated test
            final boolean t = getIntent().getBooleanExtra("autotest", false);
            ui.postDelayed(() -> sendAuto(autoItems, t), 4000);
        }
        if (state != null) web.restoreState(state);
        else {
            String pc = getIntent().getStringExtra("pc");
            web.loadUrl("file:///android_asset/index.html"
                    + (pc != null ? "?pc=" + Uri.encode(pc) : "")
                    + (getIntent().getBooleanExtra("selftest", false) ? "#selftest" : ""));
        }
    }

    private final android.os.Handler ui = new android.os.Handler(android.os.Looper.getMainLooper());
    private long lastCapsStamp = -1, lastAutoStamp = -1;
    private Boolean lastOn = null;
    private final Runnable poll = new Runnable() {
        @Override
        public void run() {
            pushState(false);
            ui.postDelayed(this, 2000);
        }
    };

    /** Sends captured products and reader status to the page (never the other way round, so the page never blocks). */
    private void pushState(boolean force) {
        if (web == null) return;
        java.io.File f = new java.io.File(getFilesDir(), PriceReaderService.CAPS_FILE);
        long stamp = f.exists() ? f.lastModified() + f.length() : 0;
        boolean on = readerOn();
        java.io.File af = new java.io.File(getFilesDir(), AutoSearch.STATUS_FILE);
        long astamp = af.exists() ? af.lastModified() + af.length() : 0;
        if (force || astamp != lastAutoStamp) {
            lastAutoStamp = astamp;
            String st = PriceReaderService.readFile(this, AutoSearch.STATUS_FILE, "");
            if (!st.isEmpty()) web.evaluateJavascript("window.wafirAuto&&window.wafirAuto(" + org.json.JSONObject.quote(st) + ")", null);
        }
        if (!force && stamp == lastCapsStamp && lastOn != null && lastOn == on) return;
        lastCapsStamp = stamp;
        lastOn = on;
        String caps = PriceReaderService.readFile(this, PriceReaderService.CAPS_FILE, "[]");
        web.evaluateJavascript("window.wafirState&&window.wafirState(" + org.json.JSONObject.quote(caps) + "," + on + ")", null);
    }

    @Override
    protected void onPause() {
        super.onPause();
        ui.removeCallbacks(poll);
    }

    private void sendAuto(String items, boolean test) {
        Intent in = new Intent(AutoSearch.ACTION_START).setPackage(getPackageName());
        in.putExtra("items", items).putExtra("test", test);
        sendBroadcast(in);
    }

    private boolean readerOn() {
        String on = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return on != null && on.contains(getPackageName() + "/");
    }

    private void openUri(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (Exception ignored) { }
    }

    /** Called from the page: launches the store's installed app, or its Play Store listing. */
    class Bridge {
        @JavascriptInterface
        public void openApp(String keywords, String query, String storeName, String storeId) {
            try {
                org.json.JSONObject it = new org.json.JSONObject();
                it.put("item", query).put("store", storeId).put("t", System.currentTimeMillis());
                PriceReaderService.writeFile(MainActivity.this, PriceReaderService.ITEM_FILE, it.toString());
            } catch (Exception ignored) { }
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("item", query));
            runOnUiThread(() -> {
                PackageManager pm = getPackageManager();
                Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> apps = pm.queryIntentActivities(main, 0);
                String[] kws = keywords.toLowerCase(Locale.ROOT).split(",");
                for (ResolveInfo ri : apps) {
                    String label = String.valueOf(ri.loadLabel(pm)).toLowerCase(Locale.ROOT);
                    String pkg = ri.activityInfo.packageName.toLowerCase(Locale.ROOT);
                    for (String k : kws) {
                        k = k.trim();
                        if (k.isEmpty()) continue;
                        if (label.contains(k) || pkg.contains(k)) {
                            Intent launch = pm.getLaunchIntentForPackage(ri.activityInfo.packageName);
                            if (launch != null) {
                                startActivity(launch);
                                return;
                            }
                        }
                    }
                }
                openUri(Uri.parse("https://play.google.com/store/search?c=apps&q=" + Uri.encode(storeName)));
            });
        }

        /** Starts the automatic search of the given items (separated by |) in every installed store app. */
        @JavascriptInterface
        public void startAuto(String items) {
            sendAuto(items, false);
        }

        @JavascriptInterface
        public void cancelAuto() {
            sendBroadcast(new Intent(AutoSearch.ACTION_CANCEL).setPackage(getPackageName()));
        }

        @JavascriptInterface
        public String getCaptured() {
            return PriceReaderService.readFile(MainActivity.this, PriceReaderService.CAPS_FILE, "[]");
        }

        @JavascriptInterface
        public void clearCaptured() {
            PriceReaderService.clearAll(MainActivity.this);
            runOnUiThread(() -> pushState(true));
        }

        @JavascriptInterface
        public boolean isReaderOn() {
            return readerOn();
        }

        @JavascriptInterface
        public void openReaderSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
                } catch (Exception ignored) { }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Our own page never needs to be read by the price reader; keeping it out of the
        // accessibility tree while the reader is on stops Android from snapshotting the WebView.
        if (web != null) web.setImportantForAccessibility(readerOn()
                ? android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
                : android.view.View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        ui.removeCallbacks(poll);
        ui.post(poll);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
        } else {
            super.onActivityResult(req, res, data);
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
}
