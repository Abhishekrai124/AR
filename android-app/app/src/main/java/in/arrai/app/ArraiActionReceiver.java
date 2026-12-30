package in.arrai.app;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;

import androidx.core.app.NotificationCompat;
import androidx.core.app.RemoteInput;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

public class ArraiActionReceiver extends BroadcastReceiver {
    public static final String ACTION_INLINE_REPLY = "in.arrai.app.ACTION_INLINE_REPLY";
    public static final String ACTION_DECLINE_CALL = "in.arrai.app.ACTION_DECLINE_CALL";
    public static final String ACTION_QUICK_CALL_REPLY = "in.arrai.app.ACTION_QUICK_CALL_REPLY";
    public static final String KEY_TEXT_REPLY = "key_text_reply";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        String recipientId = intent.getStringExtra("senderId");
        int notifId = intent.getIntExtra("notifId", 0);

        if (ACTION_INLINE_REPLY.equals(action)) {
            Bundle remoteInput = RemoteInput.getResultsFromIntent(intent);
            if (remoteInput != null && recipientId != null && !recipientId.isEmpty()) {
                CharSequence reply = remoteInput.getCharSequence(KEY_TEXT_REPLY);
                if (reply != null && reply.length() > 0) {
                    String text = reply.toString().trim();
                    final PendingResult pending = goAsync();
                    sendDmAsync(context, recipientId, text, pending);
                    NotificationManager nm = context.getSystemService(NotificationManager.class);
                    if (nm != null && notifId != 0) {
                        NotificationCompat.Builder b = new NotificationCompat.Builder(context, ArraiBackgroundService.MSG_CHANNEL_ID)
                                .setSmallIcon(android.R.drawable.ic_dialog_email)
                                .setContentTitle("Replied ✓")
                                .setContentText("You: " + text)
                                .setAutoCancel(true);
                        nm.notify(notifId, b.build());
                    }
                }
            }
        } else if (ACTION_DECLINE_CALL.equals(action)) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(9001);
        } else if (ACTION_QUICK_CALL_REPLY.equals(action)) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(9001);
            if (recipientId != null && !recipientId.isEmpty()) {
                final PendingResult pending = goAsync();
                sendDmAsync(context, recipientId, "Can't pick up right now, I'll call you back soon.", pending);
            }
        }
    }

    public static void sendDmAsync(Context context, String recipientId, String body) {
        sendDmAsync(context, recipientId, body, null);
    }

    public static void sendDmAsync(Context context, String recipientId, String body, PendingResult pending) {
        Executors.newSingleThreadExecutor().execute(() -> {
            HttpURLConnection conn = null;
            try {
                SharedPreferences prefs = context.getSharedPreferences("arrai_native_prefs", Context.MODE_PRIVATE);
                String userId = prefs.getString("userId", "");
                String token = prefs.getString("accessToken", "");
                String baseUrl = prefs.getString("supabaseUrl", "https://atphyjukjgnnbfbnizyx.supabase.co");
                String anonKey = prefs.getString("anonKey", "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l");
                if (userId.isEmpty() || token.isEmpty()) return;

                JSONObject payload = new JSONObject();
                payload.put("sender_id", userId);
                payload.put("recipient_id", recipientId);
                payload.put("body", body);

                conn = (HttpURLConnection) new URL(baseUrl + "/rest/v1/direct_messages").openConnection();
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setRequestProperty("apikey", anonKey);
                conn.setRequestProperty("Authorization", "Bearer " + token);
                conn.setRequestProperty("Content-Type", "application/json");
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(payload.toString().getBytes(StandardCharsets.UTF_8));
                }
                conn.getResponseCode();
            } catch (Exception ignored) {
            } finally {
                if (conn != null) conn.disconnect();
                if (pending != null) {
                    try { pending.finish(); } catch (Exception ignored) {}
                }
            }
        });
    }
}
