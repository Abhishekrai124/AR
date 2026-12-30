package in.arrai.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.WallpaperManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.os.PowerManager;
import android.provider.Settings;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends AppCompatActivity {
    private static final String BASE_URL = "https://arrai.in";
    private static final String CHANNEL_ID = "arrai_alerts_v1";
    private WebView webView;
    private ValueCallback<Uri[]> fileUploadCallback;
    private final ExecutorService executor = Executors.newCachedThreadPool();

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (fileUploadCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    Uri dataUri = result.getData().getData();
                    if (dataUri != null) results = new Uri[]{dataUri};
                }
                fileUploadCallback.onReceiveValue(results);
                fileUploadCallback = null;
            });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannel();
        requestRuntimePermissions();
        requestBatteryExemption();
        startArraiService();

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#0b1120"));

        webView = new WebView(this);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        LinearLayout.LayoutParams webParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1.0f);
        webView.setLayoutParams(webParams);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setGeolocationEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(true);
        ws.setSupportMultipleWindows(false);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        // Clean Chrome-like UA so Google OAuth works inside the hybrid app
        ws.setUserAgentString(ws.getUserAgentString().replace("; wv", ""));

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new ArraiNativeBridge(), "ArraiNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("upi:") || url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("intent:")) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                        return true;
                    } catch (Exception ignored) {
                        Toast.makeText(MainActivity.this, "No app installed to handle this link", Toast.LENGTH_SHORT).show();
                        return true;
                    }
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                String syncJs = "(function(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('sb-')===0&&k.indexOf('-auth-token')>0){var d=JSON.parse(localStorage.getItem(k)||'null');var s=d&&d.access_token?d:(d&&d.currentSession?d.currentSession:null);if(s&&s.access_token&&s.user&&s.user.id){window.ArraiNative&&window.ArraiNative.setSession(s.user.id,s.access_token,'https://atphyjukjgnnbfbnizyx.supabase.co','sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l');return;}}}}catch(e){}})();";
                view.evaluateJavascript(syncJs, null);
                if (url != null && url.contains("/dm")) {
                    try {
                        NotificationManager nm = getSystemService(NotificationManager.class);
                        if (nm != null) nm.cancelAll();
                    } catch (Exception ignored) {}
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    try {
                        AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                        if (am != null) {
                            am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                            am.setSpeakerphoneOn(true);
                        }
                    } catch (Exception ignored) {}
                    request.grant(request.getResources());
                });
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, true, false);
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (fileUploadCallback != null) fileUploadCallback.onReceiveValue(null);
                fileUploadCallback = filePathCallback;
                try {
                    fileChooserLauncher.launch(fileChooserParams.createIntent());
                } catch (Exception e) {
                    fileUploadCallback = null;
                    return false;
                }
                return true;
            }
        });

        // Amazon-style Hybrid Bottom Navigation Bar
        LinearLayout bottomBar = new LinearLayout(this);
        bottomBar.setOrientation(LinearLayout.HORIZONTAL);
        bottomBar.setBackgroundColor(Color.parseColor("#0f172a"));
        bottomBar.setPadding(6, 8, 6, 8);
        bottomBar.setGravity(Gravity.CENTER);

        String[][] tabs = {
                {"🏠 Home", BASE_URL + "/"},
                {"🎴 Walls", BASE_URL + "/gallery"},
                {"✨ DM", BASE_URL + "/dm"},
                {"💳 Wallet", BASE_URL + "/payment"},
                {"👤 Profile", BASE_URL + "/profile"}
        };
        final List<Button> navButtons = new ArrayList<>();
        for (String[] tab : tabs) {
            Button btn = new Button(this);
            btn.setText(tab[0]);
            btn.setTextColor(Color.parseColor("#94a3b8"));
            btn.setTextSize(11f);
            btn.setAllCaps(false);
            btn.setBackgroundColor(Color.TRANSPARENT);
            btn.setPadding(4, 6, 4, 6);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
            btn.setLayoutParams(lp);
            final String targetUrl = tab[1];
            btn.setOnClickListener(v -> {
                if (webView.getUrl() != null && webView.getUrl().startsWith(targetUrl) && !targetUrl.equals(BASE_URL + "/")) {
                    webView.reload();
                } else {
                    webView.loadUrl(targetUrl);
                }
            });
            navButtons.add(btn);
            bottomBar.addView(btn);
        }

        root.addView(webView);
        root.addView(bottomBar);
        setContentView(root);

        String initialUrl = BASE_URL;
        Intent intent = getIntent();
        if (intent != null && intent.getData() != null) {
            initialUrl = intent.getData().toString();
        } else if (intent != null && intent.getStringExtra("targetUrl") != null) {
            initialUrl = intent.getStringExtra("targetUrl");
        }
        webView.loadUrl(initialUrl);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && intent.getStringExtra("targetUrl") != null) {
            webView.loadUrl(intent.getStringExtra("targetUrl"));
        } else if (intent != null && intent.getData() != null) {
            webView.loadUrl(intent.getData().toString());
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private void requestBatteryExemption() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                PowerManager pm = getSystemService(PowerManager.class);
                if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                    Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    i.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                }
            } catch (Exception ignored) {}
        }
    }

    private void startArraiService() {
        try {
            Intent svc = new Intent(this, ArraiBackgroundService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        } catch (Exception ignored) {}
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "ARRAI Calls, Messages & Alerts", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Real-time messages, calls, and wallet alerts on lock screen");
            channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
            channel.enableVibration(true);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(channel);
        }
    }

    private void requestRuntimePermissions() {
        List<String> perms = new ArrayList<>();
        perms.add(Manifest.permission.CAMERA);
        perms.add(Manifest.permission.RECORD_AUDIO);
        perms.add(Manifest.permission.ACCESS_FINE_LOCATION);
        perms.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS);
            perms.add(Manifest.permission.READ_MEDIA_IMAGES);
        } else if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) {
            perms.add(Manifest.permission.WRITE_EXTERNAL_STORAGE);
        }
        List<String> missing = new ArrayList<>();
        for (String p : perms) {
            if (ContextCompat.checkSelfPermission(this, p) != PackageManager.PERMISSION_GRANTED) {
                missing.add(p);
            }
        }
        if (!missing.isEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toArray(new String[0]), 101);
        }
    }

    private Bitmap downloadBitmap(String imageUrl) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(imageUrl).openConnection();
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(15000);
        conn.connect();
        try (InputStream is = conn.getInputStream()) {
            return BitmapFactory.decodeStream(is);
        }
    }

    public class ArraiNativeBridge {
        @JavascriptInterface
        public boolean isNativeApp() {
            return true;
        }

        @JavascriptInterface
        public String getAppVersion() {
            return "2.1.0";
        }

        @JavascriptInterface
        public String toggleSpeakerphone() {
            try {
                AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                if (am != null) {
                    am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    boolean next = !am.isSpeakerphoneOn();
                    am.setSpeakerphoneOn(next);
                    return next ? "speaker" : "earpiece";
                }
            } catch (Exception ignored) {}
            return "speaker";
        }

        @JavascriptInterface
        public void setSpeakerphone(boolean on) {
            try {
                AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                if (am != null) {
                    am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    am.setSpeakerphoneOn(on);
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void setSession(String userId, String accessToken, String supabaseUrl, String anonKey) {
            SharedPreferences prefs = getSharedPreferences("arrai_native_prefs", MODE_PRIVATE);
            prefs.edit()
                    .putString("userId", userId != null ? userId : "")
                    .putString("accessToken", accessToken != null ? accessToken : "")
                    .putString("supabaseUrl", (supabaseUrl != null && !supabaseUrl.isEmpty()) ? supabaseUrl : "https://atphyjukjgnnbfbnizyx.supabase.co")
                    .putString("anonKey", (anonKey != null && !anonKey.isEmpty()) ? anonKey : "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l")
                    .apply();
            startArraiService();
        }

        @JavascriptInterface
        public void clearSession() {
            getSharedPreferences("arrai_native_prefs", MODE_PRIVATE).edit()
                    .remove("userId")
                    .remove("accessToken")
                    .apply();
        }

        @JavascriptInterface
        public void setWallpaper(String imageUrl, String target) {
            executor.execute(() -> {
                try {
                    Bitmap bmp = downloadBitmap(imageUrl);
                    if (bmp == null) throw new IllegalStateException("Invalid image");
                    WallpaperManager wm = WallpaperManager.getInstance(MainActivity.this);
                    if ("lock".equalsIgnoreCase(target)) {
                        wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_LOCK);
                    } else if ("both".equalsIgnoreCase(target)) {
                        wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
                    } else {
                        wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_SYSTEM);
                    }
                    runOnUiThread(() -> Toast.makeText(MainActivity.this,
                            "Wallpaper set on " + (target == null ? "home" : target) + " screen!", Toast.LENGTH_SHORT).show());
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(MainActivity.this,
                            "Could not set wallpaper: " + e.getMessage(), Toast.LENGTH_SHORT).show());
                }
            });
        }

        @JavascriptInterface
        public void saveWallpaper(String imageUrl, String filename) {
            executor.execute(() -> {
                try {
                    Bitmap bmp = downloadBitmap(imageUrl);
                    if (bmp == null) throw new IllegalStateException("Invalid image");
                    String name = (filename == null || filename.isEmpty())
                            ? "arrai_" + System.currentTimeMillis() + ".jpg"
                            : filename;
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/ARRAI");
                    }
                    Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (uri != null) {
                        try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                            bmp.compress(Bitmap.CompressFormat.JPEG, 95, out);
                        }
                    }
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved to Pictures/ARRAI!", Toast.LENGTH_SHORT).show());
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, "Save failed: " + e.getMessage(), Toast.LENGTH_SHORT).show());
                }
            });
        }

        @JavascriptInterface
        public void showNotification(String title, String body, String targetUrl) {
            Intent openIntent = new Intent(MainActivity.this, MainActivity.class);
            openIntent.putExtra("targetUrl", (targetUrl != null && !targetUrl.isEmpty()) ? targetUrl : BASE_URL);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(
                    MainActivity.this,
                    (int) (System.currentTimeMillis() & 0xffff),
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, ArraiBackgroundService.MSG_CHANNEL_ID)
                    .setSmallIcon(android.R.drawable.ic_dialog_email)
                    .setContentTitle(title != null ? title : "ARRAI")
                    .setContentText(body != null ? body : "")
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body : ""))
                    .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                    .setPriority(NotificationCompat.PRIORITY_MAX)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setDefaults(NotificationCompat.DEFAULT_ALL)
                    .setAutoCancel(true)
                    .setContentIntent(pi);

            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify((int) (System.currentTimeMillis() & 0x7fffffff), builder.build());
            }
        }
    }
}
