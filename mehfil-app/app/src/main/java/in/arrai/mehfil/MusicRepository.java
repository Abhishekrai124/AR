package in.arrai.mehfil;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import android.widget.ImageView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MusicRepository {
    private static final ExecutorService POOL = Executors.newFixedThreadPool(4);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final LruCache<String, Bitmap> IMG_CACHE = new LruCache<>(80);

    public interface TracksCallback {
        void onResult(List<Track> tracks);
    }

    public interface LyricsCallback {
        void onResult(String lyrics);
    }

    public interface DownloadCallback {
        void onDone(boolean ok, String localPathOrError);
    }

    public static void fetchTrending(TracksCallback cb) {
        searchTracks("arijit singh hindi trending hits", cb, true);
    }

    public static void searchTracks(String query, TracksCallback cb) {
        searchTracks(query, cb, false);
    }

    private static void searchTracks(String query, TracksCallback cb, boolean includeAudiusTrending) {
        POOL.execute(() -> {
            List<Track> merged = new ArrayList<>();
            Set<String> seen = new LinkedHashSet<>();

            try {
                String q = URLEncoder.encode(query != null && !query.trim().isEmpty() ? query.trim() : "trending hindi", "UTF-8");
                String saavnJson = httpGet("https://saavn.sumit.co/api/search/songs?query=" + q + "&page=1&limit=24");
                if (saavnJson != null) {
                    JSONObject root = new JSONObject(saavnJson);
                    JSONArray results = root.optJSONObject("data") != null ? root.optJSONObject("data").optJSONArray("results") : null;
                    if (results != null) {
                        for (int i = 0; i < results.length(); i++) {
                            JSONObject item = results.optJSONObject(i);
                            if (item == null) continue;
                            String stream = pickBestSaavnUrl(item.optJSONArray("downloadUrl"));
                            if (stream.isEmpty()) continue;
                            String title = cleanText(item.optString("name", "Untitled"));
                            String artist = extractSaavnArtists(item);
                            String art = pickBestSaavnUrl(item.optJSONArray("image"));
                            int dur = item.optInt("duration", 0);
                            String album = item.optJSONObject("album") != null ? cleanText(item.optJSONObject("album").optString("name", "")) : "";
                            String key = (title + "|" + artist).toLowerCase();
                            if (seen.add(key)) {
                                merged.add(new Track("svn-" + item.optString("id", String.valueOf(i)), title, artist, album, dur, art, stream));
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}

            try {
                String audUrl = includeAudiusTrending
                        ? "https://discoveryprovider.audius.co/v1/tracks/trending?limit=16&app_name=Mehfil"
                        : "https://discoveryprovider.audius.co/v1/tracks/search?query=" + URLEncoder.encode(query, "UTF-8") + "&limit=16&app_name=Mehfil";
                String audJson = httpGet(audUrl);
                if (audJson != null) {
                    JSONObject root = new JSONObject(audJson);
                    JSONArray data = root.optJSONArray("data");
                    if (data != null) {
                        for (int i = 0; i < data.length(); i++) {
                            JSONObject r = data.optJSONObject(i);
                            if (r == null) continue;
                            String id = r.optString("id", "");
                            int dur = r.optInt("duration", 0);
                            if (id.isEmpty() || dur < 45) continue;
                            String rawTitle = r.optString("title", "Untitled");
                            String title = rawTitle.replaceAll("(?i)\\s*[\\(\\[]?\\s*audius\\s*(exclusive|original)?\\s*[\\)\\]]?", "").trim();
                            if (title.isEmpty()) title = "Untitled";
                            JSONObject user = r.optJSONObject("user");
                            String artist = user != null ? user.optString("name", user.optString("handle", "Artist")) : "Artist";
                            JSONObject artObj = r.optJSONObject("artwork");
                            String art = artObj != null ? artObj.optString("480x480", artObj.optString("150x150", "")) : "";
                            String stream = "https://discoveryprovider.audius.co/v1/tracks/" + URLEncoder.encode(id, "UTF-8") + "/stream?app_name=Mehfil";
                            String key = (title + "|" + artist).toLowerCase();
                            if (seen.add(key)) {
                                merged.add(new Track("aud-" + id, title, artist, r.optString("genre", ""), dur, art, stream));
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}

            MAIN.post(() -> cb.onResult(merged));
        });
    }

    public static void fetchLyrics(String title, String artist, LyricsCallback cb) {
        POOL.execute(() -> {
            String result = "♫ " + title + " — " + artist + "\n\nNo synced lyrics found for this track.";
            try {
                String cleanT = title.replaceAll("\\([^)]*\\)|\\[[^\\]]*\\]", "").trim();
                String cleanA = artist.split(",")[0].trim();
                String url = "https://lrclib.net/api/search?track_name=" + URLEncoder.encode(cleanT, "UTF-8")
                        + "&artist_name=" + URLEncoder.encode(cleanA, "UTF-8");
                String raw = httpGet(url);
                if (raw != null) {
                    JSONArray arr = new JSONArray(raw);
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject item = arr.optJSONObject(i);
                        if (item == null) continue;
                        String synced = item.optString("syncedLyrics", "");
                        String plain = item.optString("plainLyrics", "");
                        if (!synced.isEmpty()) {
                            result = synced.replaceAll("\\[\\d{1,2}:\\d{2}(?:\\.\\d{1,3})?\\]\\s*", "").trim();
                            break;
                        } else if (!plain.isEmpty()) {
                            result = plain.trim();
                            break;
                        }
                    }
                }
            } catch (Exception ignored) {}
            final String out = result;
            MAIN.post(() -> cb.onResult(out));
        });
    }

    public static void downloadTrack(Context ctx, Track track, DownloadCallback cb) {
        POOL.execute(() -> {
            try {
                File dir = new File(ctx.getFilesDir(), "mehfil_downloads");
                if (!dir.exists()) dir.mkdirs();
                String safe = (track.title + "_" + track.artist).replaceAll("[^a-zA-Z0-9._-]+", "_");
                if (safe.length() > 48) safe = safe.substring(0, 48);
                File outFile = new File(dir, safe + ".m4a");
                HttpURLConnection conn = (HttpURLConnection) new URL(track.streamUrl).openConnection();
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(30000);
                conn.setInstanceFollowRedirects(true);
                final int code = conn.getResponseCode();
                if (code >= 400) {
                    MAIN.post(() -> cb.onDone(false, "Download failed (" + code + ")"));
                    return;
                }
                try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(outFile)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                }
                String path = outFile.getAbsolutePath();
                MAIN.post(() -> cb.onDone(true, path));
            } catch (Exception e) {
                MAIN.post(() -> cb.onDone(false, e.getMessage() != null ? e.getMessage() : "Download error"));
            }
        });
    }

    public static void loadArtwork(String url, ImageView target) {
        if (target == null) return;
        if (url == null || url.isEmpty()) {
            target.setImageResource(R.drawable.mehfil_logo);
            return;
        }
        Bitmap cached = IMG_CACHE.get(url);
        if (cached != null) {
            target.setImageBitmap(cached);
            return;
        }
        target.setImageResource(R.drawable.mehfil_logo);
        target.setTag(url);
        POOL.execute(() -> {
            try {
                HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(10000);
                try (InputStream in = conn.getInputStream()) {
                    Bitmap bmp = BitmapFactory.decodeStream(in);
                    if (bmp != null) {
                        IMG_CACHE.put(url, bmp);
                        MAIN.post(() -> {
                            if (url.equals(target.getTag())) {
                                target.setImageBitmap(bmp);
                            }
                        });
                    }
                }
            } catch (Exception ignored) {}
        });
    }

    private static String httpGet(String urlStr) {
        try {
            HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
            conn.setConnectTimeout(9000);
            conn.setReadTimeout(12000);
            conn.setRequestProperty("User-Agent", "MehfilApp/2.0");
            if (conn.getResponseCode() >= 400) return null;
            BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            br.close();
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }

    private static String pickBestSaavnUrl(JSONArray arr) {
        if (arr == null || arr.length() == 0) return "";
        JSONObject last = arr.optJSONObject(arr.length() - 1);
        return last != null ? last.optString("url", "") : "";
    }

    private static String extractSaavnArtists(JSONObject item) {
        JSONObject artists = item.optJSONObject("artists");
        if (artists != null) {
            JSONArray primary = artists.optJSONArray("primary");
            if (primary != null && primary.length() > 0) {
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < Math.min(2, primary.length()); i++) {
                    if (i > 0) sb.append(", ");
                    sb.append(cleanText(primary.optJSONObject(i).optString("name", "")));
                }
                if (sb.length() > 0) return sb.toString();
            }
        }
        return "Artist";
    }

    private static String cleanText(String s) {
        return s == null ? "" : s.replace("&amp;", "&").replace("&quot;", "\"").replace("&#039;", "'").trim();
    }
}
