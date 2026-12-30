package in.arrai.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;

import androidx.core.app.NotificationCompat;
import androidx.core.app.RemoteInput;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class ArraiBackgroundService extends Service {
    public static final String FG_CHANNEL_ID = "arrai_bg_service_v1";
    public static final String MSG_CHANNEL_ID = "arrai_messages_v2";
    public static final String CALL_CHANNEL_ID = "arrai_calls_v2";

    private ScheduledExecutorService scheduler;
    private String lastMsgIso;
    private String lastCallIso;
    private final ConcurrentHashMap<String, String[]> senderCache = new ConcurrentHashMap<>();

    @Override
    public void onCreate() {
        super.onCreate();
        createChannels();
        String nowIso = currentIsoUtc();
        SharedPreferences prefs = getSharedPreferences("arrai_native_prefs", MODE_PRIVATE);
        lastMsgIso = prefs.getString("lastMsgIso", nowIso);
        lastCallIso = prefs.getString("lastCallIso", nowIso);

        Notification fgNotif = new NotificationCompat.Builder(this, FG_CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_email)
                .setContentTitle("ARRAI")
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setVisibility(NotificationCompat.VISIBILITY_SECRET)
                .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_DEFERRED)
                .setLocalOnly(true)
                .setSilent(true)
                .build();
        startForeground(1001, fgNotif);

        scheduler = Executors.newSingleThreadScheduledExecutor();
        scheduler.scheduleWithFixedDelay(this::pollSupabase, 2, 4, TimeUnit.SECONDS);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        try {
            Intent restart = new Intent(getApplicationContext(), ArraiBackgroundService.class);
            PendingIntent pi = PendingIntent.getService(
                    getApplicationContext(), 1002, restart,
                    PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
            if (am != null) {
                am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + 2000, pi);
            }
        } catch (Exception ignored) {}
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        if (scheduler != null) scheduler.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private String currentIsoUtc() {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
        return sdf.format(new Date());
    }

    private void createChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm == null) return;

            NotificationChannel fg = new NotificationChannel(
                    FG_CHANNEL_ID, "ARRAI Background Connection", NotificationManager.IMPORTANCE_MIN);
            fg.setShowBadge(false);
            nm.createNotificationChannel(fg);

            NotificationChannel msg = new NotificationChannel(
                    MSG_CHANNEL_ID, "ARRAI Messages & Alerts", NotificationManager.IMPORTANCE_HIGH);
            msg.setDescription("WhatsApp-style message & wallet alerts with inline reply");
            msg.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            msg.enableVibration(true);
            msg.setVibrationPattern(new long[]{0, 250, 120, 250});
            nm.createNotificationChannel(msg);

            Uri ringUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            NotificationChannel call = new NotificationChannel(
                    CALL_CHANNEL_ID, "ARRAI Incoming Calls", NotificationManager.IMPORTANCE_HIGH);
            call.setDescription("Full-screen incoming voice & video call alerts");
            call.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            call.enableVibration(true);
            call.setVibrationPattern(new long[]{0, 500, 300, 500, 300, 500});
            call.setSound(ringUri, new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            nm.createNotificationChannel(call);
        }
    }

    private void pollSupabase() {
        try {
            SharedPreferences prefs = getSharedPreferences("arrai_native_prefs", MODE_PRIVATE);
            String userId = prefs.getString("userId", "");
            String token = prefs.getString("accessToken", "");
            String baseUrl = prefs.getString("supabaseUrl", "https://atphyjukjgnnbfbnizyx.supabase.co");
            String anonKey = prefs.getString("anonKey", "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l");
            if (userId.isEmpty() || token.isEmpty()) return;

            // 1. Check incoming Direct Messages
            String msgUrl = baseUrl + "/rest/v1/direct_messages?recipient_id=eq." + URLEncoder.encode(userId, "UTF-8")
                    + "&created_at=gt." + URLEncoder.encode(lastMsgIso, "UTF-8")
                    + "&order=created_at.asc&limit=5";
            JSONArray msgs = fetchJsonArray(msgUrl, anonKey, token);
            if (msgs != null && msgs.length() > 0) {
                for (int i = 0; i < msgs.length(); i++) {
                    JSONObject m = msgs.getJSONObject(i);
                    String createdAt = m.optString("created_at", "");
                    if (!createdAt.isEmpty()) lastMsgIso = createdAt;
                    String senderId = m.optString("sender_id", "");
                    String body = m.optString("body", "New message");
                    if (body.startsWith("[CALL_LOG]")) continue;
                    String[] info = lookupSenderInfo(baseUrl, anonKey, token, senderId);
                    Bitmap avatarBmp = downloadSmallAvatar(info[1]);
                    fireMessageNotification(senderId, info[0], body, avatarBmp, "https://arrai.in/dm?with=" + senderId);
                }
                prefs.edit().putString("lastMsgIso", lastMsgIso).apply();
            }

            // 2. Check incoming Call Signals (column is kind=eq.offer)
            String callUrl = baseUrl + "/rest/v1/call_signals?recipient_id=eq." + URLEncoder.encode(userId, "UTF-8")
                    + "&kind=eq.offer&created_at=gt." + URLEncoder.encode(lastCallIso, "UTF-8")
                    + "&order=created_at.asc&limit=3";
            JSONArray calls = fetchJsonArray(callUrl, anonKey, token);
            if (calls != null && calls.length() > 0) {
                for (int i = 0; i < calls.length(); i++) {
                    JSONObject c = calls.getJSONObject(i);
                    String createdAt = c.optString("created_at", "");
                    if (!createdAt.isEmpty()) lastCallIso = createdAt;
                    String senderId = c.optString("sender_id", "");
                    JSONObject payload = c.optJSONObject("payload");
                    String mode = (payload != null && !payload.optBoolean("withVideo", true)) ? "audio" : "video";
                    String[] info = lookupSenderInfo(baseUrl, anonKey, token, senderId);
                    Bitmap avatarBmp = downloadSmallAvatar(info[1]);
                    fireCallNotification(senderId, info[0], info[1], avatarBmp, mode);
                }
                prefs.edit().putString("lastCallIso", lastCallIso).apply();
            }
        } catch (Exception ignored) {
        }
    }

    private String[] lookupSenderInfo(String baseUrl, String anonKey, String token, String senderId) {
        String name = "ARRAI Member";
        String avatarUrl = "";
        if (senderId == null || senderId.isEmpty()) return new String[]{name, avatarUrl};
        String[] cached = senderCache.get(senderId);
        if (cached != null) return cached;
        try {
            String u = baseUrl + "/rest/v1/profiles?id=eq." + URLEncoder.encode(senderId, "UTF-8") + "&select=display_name,username,avatar_url&limit=1";
            JSONArray arr = fetchJsonArray(u, anonKey, token);
            if (arr != null && arr.length() > 0) {
                JSONObject p = arr.getJSONObject(0);
                String dn = p.optString("display_name", "");
                String un = p.optString("username", "");
                avatarUrl = p.optString("avatar_url", "");
                if (!dn.isEmpty()) name = dn + (!un.isEmpty() ? " (@" + un + ")" : "");
                else if (!un.isEmpty()) name = "@" + un;
                String[] res = new String[]{name, avatarUrl};
                senderCache.put(senderId, res);
                return res;
            }
        } catch (Exception ignored) {}
        return new String[]{name, avatarUrl};
    }

    private Bitmap downloadSmallAvatar(String avatarUrl) {
        if (avatarUrl == null || avatarUrl.isEmpty()) return null;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(avatarUrl).openConnection();
            c.setConnectTimeout(5000);
            c.setReadTimeout(5000);
            try (InputStream is = c.getInputStream()) {
                return BitmapFactory.decodeStream(is);
            }
        } catch (Exception ignored) {
            return null;
        }
    }

    private JSONArray fetchJsonArray(String urlStr, String anonKey, String token) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(urlStr).openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setRequestProperty("apikey", anonKey);
            conn.setRequestProperty("Authorization", "Bearer " + token);
            if (conn.getResponseCode() != 200) return null;
            BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            br.close();
            return new JSONArray(sb.toString());
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private String formatNotificationBody(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "New message";
        String b = raw.trim();
        if (b.startsWith("[PAYMENT_REQUEST|")) return "🪙 Sent you a Payment Request";
        if (b.startsWith("[GROUP_CALL_INVITE|")) return "👥 Invited you to a Group Call";
        if (b.startsWith("[ARRAI FINANCIAL SYSTEM")) return b.replace("[ARRAI FINANCIAL SYSTEM · ", "💳 ").replace("]", "");
        return b;
    }

    private void fireMessageNotification(String senderId, String title, String body, Bitmap avatarBmp, String targetUrl) {
        int notifId = (senderId != null ? senderId.hashCode() : (int) System.currentTimeMillis()) & 0x7fffffff;
        if (notifId == 0) notifId = 2001;
        String cleanBody = formatNotificationBody(body);

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.putExtra("targetUrl", targetUrl);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(
                this, notifId, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        RemoteInput remoteInput = new RemoteInput.Builder(ArraiActionReceiver.KEY_TEXT_REPLY)
                .setLabel("Reply to " + title + "…")
                .build();
        Intent replyIntent = new Intent(this, ArraiActionReceiver.class);
        replyIntent.setAction(ArraiActionReceiver.ACTION_INLINE_REPLY);
        replyIntent.putExtra("senderId", senderId);
        replyIntent.putExtra("notifId", notifId);
        int replyFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE
                : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent replyPi = PendingIntent.getBroadcast(this, notifId + 1, replyIntent, replyFlags);
        NotificationCompat.Action replyAction = new NotificationCompat.Action.Builder(
                android.R.drawable.ic_menu_send, "Reply", replyPi)
                .addRemoteInput(remoteInput)
                .setAllowGeneratedReplies(true)
                .build();

        androidx.core.app.Person senderPerson = new androidx.core.app.Person.Builder()
                .setName(title)
                .build();
        NotificationCompat.MessagingStyle style = new NotificationCompat.MessagingStyle(senderPerson)
                .addMessage(cleanBody, System.currentTimeMillis(), senderPerson);

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, MSG_CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_email)
                .setLargeIcon(avatarBmp)
                .setContentTitle(title)
                .setContentText(cleanBody)
                .setStyle(style)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .addAction(replyAction);

        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.notify(notifId, b.build());
    }

    private void fireCallNotification(String senderId, String callerName, String avatarUrl, Bitmap avatarBmp, String mode) {
        Intent dialerIntent = new Intent(this, IncomingCallActivity.class);
        dialerIntent.putExtra("senderId", senderId);
        dialerIntent.putExtra("callerName", callerName);
        dialerIntent.putExtra("avatarUrl", avatarUrl);
        dialerIntent.putExtra("mode", mode);
        dialerIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
        PendingIntent fullPi = PendingIntent.getActivity(
                this, 9001, dialerIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent answerIntent = new Intent(this, MainActivity.class);
        answerIntent.putExtra("targetUrl", "https://arrai.in/dm?with=" + senderId);
        answerIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent answerPi = PendingIntent.getActivity(
                this, 9002, answerIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent declineIntent = new Intent(this, ArraiActionReceiver.class);
        declineIntent.setAction(ArraiActionReceiver.ACTION_DECLINE_CALL);
        declineIntent.putExtra("senderId", senderId);
        PendingIntent declinePi = PendingIntent.getBroadcast(
                this, 9003, declineIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent quickReplyIntent = new Intent(this, ArraiActionReceiver.class);
        quickReplyIntent.setAction(ArraiActionReceiver.ACTION_QUICK_CALL_REPLY);
        quickReplyIntent.putExtra("senderId", senderId);
        PendingIntent quickReplyPi = PendingIntent.getBroadcast(
                this, 9004, quickReplyIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        String callLabel = "audio".equalsIgnoreCase(mode) ? "Incoming Voice Call" : "Incoming Video Call";
        try {
            startActivity(dialerIntent);
        } catch (Exception ignored) {}

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CALL_CHANNEL_ID)
                .setSmallIcon(android.R.drawable.sym_call_incoming)
                .setLargeIcon(avatarBmp)
                .setContentTitle(callerName)
                .setContentText(callLabel)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(true)
                .setFullScreenIntent(fullPi, true)
                .setContentIntent(fullPi)
                .addAction(android.R.drawable.sym_action_call, "Answer", answerPi)
                .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Decline", declinePi)
                .addAction(android.R.drawable.ic_dialog_email, "Busy Reply", quickReplyPi);

        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.notify(9001, b.build());
    }
}
