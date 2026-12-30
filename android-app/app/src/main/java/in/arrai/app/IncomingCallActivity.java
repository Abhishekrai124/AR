package in.arrai.app;

import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.Executors;

public class IncomingCallActivity extends AppCompatActivity {
    private Ringtone ringtone;
    private Vibrator vibrator;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = getSystemService(KeyguardManager.class);
            if (km != null) km.requestDismissKeyguard(this, null);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);

        String callerId = getIntent().getStringExtra("senderId");
        String callerName = getIntent().getStringExtra("callerName");
        String avatarUrl = getIntent().getStringExtra("avatarUrl");
        String mode = getIntent().getStringExtra("mode");
        if (callerName == null || callerName.isEmpty()) callerName = "ARRAI Member";

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#090f1d"));
        root.setPadding(48, 80, 48, 80);

        TextView badge = new TextView(this);
        badge.setText("audio".equalsIgnoreCase(mode) ? "📞 INCOMING VOICE CALL" : "📹 INCOMING VIDEO CALL");
        badge.setTextColor(Color.parseColor("#38bdf8"));
        badge.setTextSize(13f);
        badge.setGravity(Gravity.CENTER);

        ImageView avatar = new ImageView(this);
        LinearLayout.LayoutParams avParams = new LinearLayout.LayoutParams(240, 240);
        avParams.topMargin = 40;
        avParams.bottomMargin = 28;
        avatar.setLayoutParams(avParams);
        avatar.setImageResource(android.R.drawable.sym_def_app_icon);
        if (avatarUrl != null && !avatarUrl.isEmpty()) {
            Executors.newSingleThreadExecutor().execute(() -> {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(avatarUrl).openConnection();
                    c.setConnectTimeout(6000);
                    try (InputStream is = c.getInputStream()) {
                        Bitmap bmp = BitmapFactory.decodeStream(is);
                        if (bmp != null) runOnUiThread(() -> avatar.setImageBitmap(bmp));
                    }
                } catch (Exception ignored) {}
            });
        }

        TextView nameTv = new TextView(this);
        nameTv.setText(callerName);
        nameTv.setTextColor(Color.WHITE);
        nameTv.setTextSize(26f);
        nameTv.setGravity(Gravity.CENTER);

        TextView subTv = new TextView(this);
        subTv.setText("ARRAI Encrypted Call");
        subTv.setTextColor(Color.parseColor("#94a3b8"));
        subTv.setTextSize(14f);
        subTv.setGravity(Gravity.CENTER);
        subTv.setPadding(0, 8, 0, 64);

        LinearLayout btnRow = new LinearLayout(this);
        btnRow.setOrientation(LinearLayout.HORIZONTAL);
        btnRow.setGravity(Gravity.CENTER);

        Button declineBtn = makeCircleBtn("Decline", "#e11d48");
        Button answerBtn = makeCircleBtn("Answer", "#10b981");
        LinearLayout.LayoutParams gap = new LinearLayout.LayoutParams(220, 140);
        gap.setMargins(24, 0, 24, 0);
        declineBtn.setLayoutParams(gap);
        answerBtn.setLayoutParams(gap);
        btnRow.addView(declineBtn);
        btnRow.addView(answerBtn);

        Button quickReplyBtn = new Button(this);
        quickReplyBtn.setText("💬 Reply: \"Can't talk right now\"");
        quickReplyBtn.setTextColor(Color.parseColor("#e2e8f0"));
        quickReplyBtn.setBackgroundColor(Color.parseColor("#1e293b"));
        quickReplyBtn.setAllCaps(false);
        LinearLayout.LayoutParams qrParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        qrParams.topMargin = 44;
        quickReplyBtn.setLayoutParams(qrParams);
        quickReplyBtn.setPadding(32, 20, 32, 20);

        root.addView(badge);
        root.addView(avatar);
        root.addView(nameTv);
        root.addView(subTv);
        root.addView(btnRow);
        root.addView(quickReplyBtn);
        setContentView(root);

        startRinging();

        answerBtn.setOnClickListener(v -> {
            stopRinging();
            cancelCallNotification();
            Intent openMain = new Intent(this, MainActivity.class);
            openMain.putExtra("targetUrl", "https://arrai.in/dm?with=" + (callerId != null ? callerId : ""));
            openMain.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(openMain);
            finish();
        });

        declineBtn.setOnClickListener(v -> {
            stopRinging();
            cancelCallNotification();
            finish();
        });

        quickReplyBtn.setOnClickListener(v -> {
            stopRinging();
            cancelCallNotification();
            if (callerId != null && !callerId.isEmpty()) {
                ArraiActionReceiver.sendDmAsync(this, callerId, "Can't pick up right now, I'll call you back soon.");
            }
            finish();
        });
    }

    private Button makeCircleBtn(String label, String hexColor) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextColor(Color.WHITE);
        b.setAllCaps(false);
        GradientDrawable gd = new GradientDrawable();
        gd.setColor(Color.parseColor(hexColor));
        gd.setCornerRadius(70f);
        b.setBackground(gd);
        return b;
    }

    private void startRinging() {
        try {
            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            ringtone = RingtoneManager.getRingtone(this, uri);
            if (ringtone != null) ringtone.play();
            vibrator = getSystemService(Vibrator.class);
            if (vibrator != null) {
                long[] pattern = {0, 500, 300, 500};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    vibrator.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {}
    }

    private void stopRinging() {
        try { if (ringtone != null) ringtone.stop(); } catch (Exception ignored) {}
        try { if (vibrator != null) vibrator.cancel(); } catch (Exception ignored) {}
    }

    private void cancelCallNotification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(9001);
    }

    @Override
    protected void onDestroy() {
        stopRinging();
        super.onDestroy();
    }
}
