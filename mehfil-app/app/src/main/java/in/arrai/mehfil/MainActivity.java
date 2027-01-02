package in.arrai.mehfil;

import android.content.SharedPreferences;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.bottomnavigation.BottomNavigationView;

import org.json.JSONArray;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public class MainActivity extends AppCompatActivity {
    private static final String PREFS = "mehfil_prefs_v1";
    private static final String KEY_FAVS = "favs_json";
    private static final String KEY_RECENT = "recent_json";
    private static final String KEY_DOWNLOADS = "downloads_json";

    private SharedPreferences prefs;
    private final List<Track> favList = new ArrayList<>();
    private final List<Track> recentList = new ArrayList<>();
    private final List<Track> downloadList = new ArrayList<>();
    private final Set<String> favIds = new HashSet<>();
    private final Set<String> downloadIds = new HashSet<>();

    private TrackAdapter adapter;
    private List<Track> activeQueue = new ArrayList<>();
    private int currentIndex = -1;
    private Track currentTrack = null;

    private MediaPlayer mediaPlayer;
    private boolean isPrepared = false;
    private boolean isShuffle = false;
    private boolean isRepeat = false;
    private int currentNavId = R.id.nav_home;
    private String libMode = "favs";

    private final Handler uiHandler = new Handler(Looper.getMainLooper());
    private final Runnable progressTask = new Runnable() {
        @Override
        public void run() {
            if (mediaPlayer != null && isPrepared) {
                try {
                    int pos = mediaPlayer.getCurrentPosition();
                    int dur = Math.max(1, mediaPlayer.getDuration());
                    npSeekBar.setMax(dur);
                    npSeekBar.setProgress(pos);
                    npCurTime.setText(fmtMs(pos));
                    npDurTime.setText(fmtMs(dur));
                } catch (Exception ignored) {}
            }
            uiHandler.postDelayed(this, 600);
        }
    };

    private LinearLayout searchBarWrap, libraryTabsWrap, moodChipsContainer, miniPlayer, nowPlayingSheet;
    private View moodScroll;
    private EditText searchInput;
    private ProgressBar loadingBar;
    private TextView emptyLabel, headerSubtitle;
    private ImageView miniArt, npArtwork;
    private TextView miniTitle, miniArtist, npTitle, npArtist, npCurTime, npDurTime, npLyricsText;
    private ImageButton miniPlayPauseBtn, npPlayPauseBtn, npFavBtn;
    private ScrollView npLyricsScroll;
    private SeekBar npSeekBar;
    private Button npShuffleBtn, npRepeatBtn;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        getWindow().setStatusBarColor(Color.parseColor("#0D0A1A"));
        getWindow().setNavigationBarColor(Color.parseColor("#16112B"));

        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        loadSavedLists();

        bindViews();
        setupMoodChips();
        setupPlayerControls();
        setupNav();

        loadTrending();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (nowPlayingSheet.getVisibility() == View.VISIBLE) {
                    nowPlayingSheet.setVisibility(View.GONE);
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    private void bindViews() {
        searchBarWrap = findViewById(R.id.searchBarWrap);
        libraryTabsWrap = findViewById(R.id.libraryTabsWrap);
        moodScroll = findViewById(R.id.moodScroll);
        moodChipsContainer = findViewById(R.id.moodChipsContainer);
        searchInput = findViewById(R.id.searchInput);
        loadingBar = findViewById(R.id.loadingBar);
        emptyLabel = findViewById(R.id.emptyLabel);
        headerSubtitle = findViewById(R.id.headerSubtitle);

        miniPlayer = findViewById(R.id.miniPlayer);
        miniArt = findViewById(R.id.miniArt);
        miniTitle = findViewById(R.id.miniTitle);
        miniArtist = findViewById(R.id.miniArtist);
        miniPlayPauseBtn = findViewById(R.id.miniPlayPauseBtn);

        nowPlayingSheet = findViewById(R.id.nowPlayingSheet);
        npArtwork = findViewById(R.id.npArtwork);
        npTitle = findViewById(R.id.npTitle);
        npArtist = findViewById(R.id.npArtist);
        npCurTime = findViewById(R.id.npCurTime);
        npDurTime = findViewById(R.id.npDurTime);
        npSeekBar = findViewById(R.id.npSeekBar);
        npPlayPauseBtn = findViewById(R.id.npPlayPauseBtn);
        npFavBtn = findViewById(R.id.npFavBtn);
        npLyricsScroll = findViewById(R.id.npLyricsScroll);
        npLyricsText = findViewById(R.id.npLyricsText);
        npShuffleBtn = findViewById(R.id.npShuffleBtn);
        npRepeatBtn = findViewById(R.id.npRepeatBtn);

        RecyclerView rv = findViewById(R.id.tracksRecycler);
        rv.setLayoutManager(new LinearLayoutManager(this));
        adapter = new TrackAdapter(favIds, downloadIds, new TrackAdapter.Listener() {
            @Override
            public void onPlay(Track track, int position) {
                activeQueue = new ArrayList<>(adapter.getTracks());
                currentIndex = position;
                playTrack(track);
            }

            @Override
            public void onToggleFav(Track track) {
                toggleFavorite(track);
            }

            @Override
            public void onDownload(Track track) {
                startDownload(track);
            }
        });
        rv.setAdapter(adapter);

        findViewById(R.id.searchBtn).setOnClickListener(v -> runSearch(searchInput.getText().toString()));
        searchInput.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                runSearch(searchInput.getText().toString());
                return true;
            }
            return false;
        });

        findViewById(R.id.libFavsBtn).setOnClickListener(v -> { libMode = "favs"; showLibrary(); });
        findViewById(R.id.libRecentBtn).setOnClickListener(v -> { libMode = "recent"; showLibrary(); });
        findViewById(R.id.libDownloadsBtn).setOnClickListener(v -> { libMode = "downloads"; showLibrary(); });
    }

    private void setupMoodChips() {
        String[][] moods = {
                {"🔥 Trending", ""},
                {"🇮🇳 Bollywood", "hindi bollywood hits"},
                {"🎧 Lo-Fi", "lofi chill beats"},
                {"🔥 Punjabi", "punjabi hits"},
                {"🎌 Anime OST", "anime ost opening"},
                {"⚡ Workout", "phonk workout"},
                {"💔 Soulful", "arijit singh soulful"},
                {"🎉 Party", "party dance hits"}
        };
        moodChipsContainer.removeAllViews();
        for (String[] m : moods) {
            Button b = new Button(this);
            b.setText(m[0]);
            b.setAllCaps(false);
            b.setTextSize(12f);
            b.setTextColor(Color.parseColor("#F8FAFC"));
            b.setBackgroundColor(Color.parseColor("#1F183B"));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            lp.setMarginEnd(16);
            b.setLayoutParams(lp);
            b.setPadding(28, 12, 28, 12);
            final String q = m[1];
            b.setOnClickListener(v -> {
                if (q.isEmpty()) loadTrending();
                else runSearch(q);
            });
            moodChipsContainer.addView(b);
        }
    }

    private void setupNav() {
        BottomNavigationView nav = findViewById(R.id.bottomNav);
        nav.setOnItemSelectedListener(item -> {
            currentNavId = item.getItemId();
            searchBarWrap.setVisibility(currentNavId == R.id.nav_search ? View.VISIBLE : View.GONE);
            moodScroll.setVisibility(currentNavId == R.id.nav_library ? View.GONE : View.VISIBLE);
            libraryTabsWrap.setVisibility(currentNavId == R.id.nav_library ? View.VISIBLE : View.GONE);
            emptyLabel.setVisibility(View.GONE);
            if (currentNavId == R.id.nav_home) {
                headerSubtitle.setText("Pure Music · Full Tracks");
                loadTrending();
            } else if (currentNavId == R.id.nav_search) {
                headerSubtitle.setText("Search Global Catalog");
            } else if (currentNavId == R.id.nav_library) {
                headerSubtitle.setText("Favorites, Recent & Offline");
                showLibrary();
            }
            return true;
        });
    }

    private void setupPlayerControls() {
        miniPlayer.setOnClickListener(v -> nowPlayingSheet.setVisibility(View.VISIBLE));
        findViewById(R.id.npCloseBtn).setOnClickListener(v -> nowPlayingSheet.setVisibility(View.GONE));
        miniPlayPauseBtn.setOnClickListener(v -> togglePlayPause());
        npPlayPauseBtn.setOnClickListener(v -> togglePlayPause());
        findViewById(R.id.miniNextBtn).setOnClickListener(v -> stepTrack(1));
        findViewById(R.id.npNextBtn).setOnClickListener(v -> stepTrack(1));
        findViewById(R.id.npPrevBtn).setOnClickListener(v -> stepTrack(-1));

        npFavBtn.setOnClickListener(v -> {
            if (currentTrack != null) toggleFavorite(currentTrack);
        });
        findViewById(R.id.npDownloadBtn).setOnClickListener(v -> {
            if (currentTrack != null) startDownload(currentTrack);
        });

        findViewById(R.id.npLyricsToggleBtn).setOnClickListener(v -> {
            boolean show = npLyricsScroll.getVisibility() != View.VISIBLE;
            npLyricsScroll.setVisibility(show ? View.VISIBLE : View.GONE);
        });

        npShuffleBtn.setOnClickListener(v -> {
            isShuffle = !isShuffle;
            npShuffleBtn.setAlpha(isShuffle ? 1f : 0.45f);
            Toast.makeText(this, isShuffle ? "Shuffle ON" : "Shuffle OFF", Toast.LENGTH_SHORT).show();
        });
        npRepeatBtn.setOnClickListener(v -> {
            isRepeat = !isRepeat;
            npRepeatBtn.setAlpha(isRepeat ? 1f : 0.45f);
            if (mediaPlayer != null) mediaPlayer.setLooping(isRepeat);
            Toast.makeText(this, isRepeat ? "Repeat ON" : "Repeat OFF", Toast.LENGTH_SHORT).show();
        });
        npShuffleBtn.setAlpha(0.45f);
        npRepeatBtn.setAlpha(0.45f);

        npSeekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar sb, int progress, boolean fromUser) {
                if (fromUser && mediaPlayer != null && isPrepared) {
                    mediaPlayer.seekTo(progress);
                }
            }
            @Override public void onStartTrackingTouch(SeekBar sb) {}
            @Override public void onStopTrackingTouch(SeekBar sb) {}
        });
    }

    private void loadTrending() {
        loadingBar.setVisibility(View.VISIBLE);
        emptyLabel.setVisibility(View.GONE);
        MusicRepository.fetchTrending(tracks -> {
            loadingBar.setVisibility(View.GONE);
            adapter.setTracks(tracks);
            if (tracks.isEmpty()) {
                emptyLabel.setText("No tracks loaded. Check internet connection.");
                emptyLabel.setVisibility(View.VISIBLE);
            }
        });
    }

    private void runSearch(String q) {
        if (q == null || q.trim().isEmpty()) return;
        loadingBar.setVisibility(View.VISIBLE);
        emptyLabel.setVisibility(View.GONE);
        MusicRepository.searchTracks(q.trim(), tracks -> {
            loadingBar.setVisibility(View.GONE);
            adapter.setTracks(tracks);
            if (tracks.isEmpty()) {
                emptyLabel.setText("No songs found for \"" + q + "\"");
                emptyLabel.setVisibility(View.VISIBLE);
            }
        });
    }

    private void showLibrary() {
        loadingBar.setVisibility(View.GONE);
        List<Track> list = "recent".equals(libMode) ? recentList : "downloads".equals(libMode) ? downloadList : favList;
        adapter.setTracks(list);
        emptyLabel.setText("downloads".equals(libMode) ? "No offline songs yet. Tap ⬇ on any song!"
                : "recent".equals(libMode) ? "No recently played songs yet."
                : "No favorites yet. Tap ★ on any song!");
        emptyLabel.setVisibility(list.isEmpty() ? View.VISIBLE : View.GONE);
    }

    private void playTrack(Track track) {
        if (track == null || track.getPlayableUrl() == null || track.getPlayableUrl().isEmpty()) return;
        currentTrack = track;
        recordRecent(track);

        miniPlayer.setVisibility(View.VISIBLE);
        miniTitle.setText(track.title);
        miniArtist.setText(track.artist);
        npTitle.setText(track.title);
        npArtist.setText(track.artist);
        MusicRepository.loadArtwork(track.artworkUrl, miniArt);
        MusicRepository.loadArtwork(track.artworkUrl, npArtwork);
        updateFavIcon();

        npLyricsText.setText("Loading lyrics for " + track.title + "…");
        MusicRepository.fetchLyrics(track.title, track.artist, text -> npLyricsText.setText(text));

        releasePlayer();
        isPrepared = false;
        mediaPlayer = new MediaPlayer();
        mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
        mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
        try {
            mediaPlayer.setDataSource(track.getPlayableUrl());
            mediaPlayer.setLooping(isRepeat);
            mediaPlayer.setOnPreparedListener(mp -> {
                isPrepared = true;
                mp.start();
                updatePlayIcons(true);
                uiHandler.removeCallbacks(progressTask);
                uiHandler.post(progressTask);
            });
            mediaPlayer.setOnCompletionListener(mp -> {
                if (!isRepeat) stepTrack(1);
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                Toast.makeText(this, "Skipping unavailable stream…", Toast.LENGTH_SHORT).show();
                stepTrack(1);
                return true;
            });
            mediaPlayer.prepareAsync();
        } catch (Exception e) {
            Toast.makeText(this, "Cannot play this track", Toast.LENGTH_SHORT).show();
        }
    }

    private void togglePlayPause() {
        if (mediaPlayer == null || !isPrepared) return;
        if (mediaPlayer.isPlaying()) {
            mediaPlayer.pause();
            updatePlayIcons(false);
        } else {
            mediaPlayer.start();
            updatePlayIcons(true);
        }
    }

    private void stepTrack(int delta) {
        if (activeQueue.isEmpty()) return;
        if (isShuffle && activeQueue.size() > 1) {
            currentIndex = new Random().nextInt(activeQueue.size());
        } else {
            currentIndex = ((currentIndex + delta) % activeQueue.size() + activeQueue.size()) % activeQueue.size();
        }
        playTrack(activeQueue.get(currentIndex));
    }

    private void updatePlayIcons(boolean playing) {
        int res = playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play;
        miniPlayPauseBtn.setImageResource(res);
        npPlayPauseBtn.setImageResource(res);
    }

    private void updateFavIcon() {
        if (currentTrack == null) return;
        boolean fav = favIds.contains(currentTrack.id);
        npFavBtn.setImageResource(fav ? android.R.drawable.btn_star_big_on : android.R.drawable.btn_star_big_off);
    }

    private void toggleFavorite(Track t) {
        if (favIds.contains(t.id)) {
            favIds.remove(t.id);
            favList.removeIf(x -> x.id.equals(t.id));
            Toast.makeText(this, "Removed from Favorites", Toast.LENGTH_SHORT).show();
        } else {
            favIds.add(t.id);
            favList.add(0, t);
            Toast.makeText(this, "Added to Favorites ♥", Toast.LENGTH_SHORT).show();
        }
        saveList(KEY_FAVS, favList);
        adapter.notifyDataSetChanged();
        updateFavIcon();
        if (currentNavId == R.id.nav_library && "favs".equals(libMode)) showLibrary();
    }

    private void startDownload(Track t) {
        Toast.makeText(this, "Downloading " + t.title + "…", Toast.LENGTH_SHORT).show();
        MusicRepository.downloadTrack(this, t, (ok, res) -> {
            if (ok) {
                t.localPath = res;
                downloadIds.add(t.id);
                downloadList.removeIf(x -> x.id.equals(t.id));
                downloadList.add(0, t);
                saveList(KEY_DOWNLOADS, downloadList);
                adapter.notifyDataSetChanged();
                Toast.makeText(this, "Saved offline ✓", Toast.LENGTH_SHORT).show();
            } else {
                Toast.makeText(this, "Download failed: " + res, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void recordRecent(Track t) {
        recentList.removeIf(x -> x.id.equals(t.id));
        recentList.add(0, t);
        if (recentList.size() > 30) recentList.subList(30, recentList.size()).clear();
        saveList(KEY_RECENT, recentList);
    }

    private void loadSavedLists() {
        readList(KEY_FAVS, favList);
        for (Track t : favList) favIds.add(t.id);
        readList(KEY_RECENT, recentList);
        readList(KEY_DOWNLOADS, downloadList);
        for (Track t : downloadList) downloadIds.add(t.id);
    }

    private void readList(String key, List<Track> target) {
        target.clear();
        try {
            JSONArray arr = new JSONArray(prefs.getString(key, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                Track t = Track.fromJson(arr.optJSONObject(i));
                if (t != null) target.add(t);
            }
        } catch (Exception ignored) {}
    }

    private void saveList(String key, List<Track> list) {
        JSONArray arr = new JSONArray();
        for (Track t : list) arr.put(t.toJson());
        prefs.edit().putString(key, arr.toString()).apply();
    }

    private void releasePlayer() {
        uiHandler.removeCallbacks(progressTask);
        if (mediaPlayer != null) {
            try { mediaPlayer.stop(); } catch (Exception ignored) {}
            try { mediaPlayer.release(); } catch (Exception ignored) {}
            mediaPlayer = null;
        }
    }

    private static String fmtMs(int ms) {
        int sec = Math.max(0, ms / 1000);
        return String.format("%02d:%02d", sec / 60, sec % 60);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        releasePlayer();
    }
}
