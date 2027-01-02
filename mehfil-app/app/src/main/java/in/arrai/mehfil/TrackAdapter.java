package in.arrai.mehfil;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

public class TrackAdapter extends RecyclerView.Adapter<TrackAdapter.VH> {
    public interface Listener {
        void onPlay(Track track, int position);
        void onToggleFav(Track track);
        void onDownload(Track track);
    }

    private final List<Track> items = new ArrayList<>();
    private final Set<String> favIds;
    private final Set<String> downloadedIds;
    private final Listener listener;

    public TrackAdapter(Set<String> favIds, Set<String> downloadedIds, Listener listener) {
        this.favIds = favIds;
        this.downloadedIds = downloadedIds;
        this.listener = listener;
    }

    public void setTracks(List<Track> list) {
        items.clear();
        if (list != null) items.addAll(list);
        notifyDataSetChanged();
    }

    public List<Track> getTracks() {
        return items;
    }

    @NonNull
    @Override
    public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_track, parent, false);
        return new VH(v);
    }

    @Override
    public void onBindViewHolder(@NonNull VH h, int pos) {
        Track t = items.get(pos);
        h.title.setText(t.title != null ? t.title : "Untitled");
        String dur = t.durationSec > 0 ? String.format("%02d:%02d", t.durationSec / 60, t.durationSec % 60) : "Full";
        String offlineTag = (t.localPath != null && !t.localPath.isEmpty()) || downloadedIds.contains(t.id) ? " · Offline ✓" : "";
        h.sub.setText((t.artist != null ? t.artist : "Artist") + " · " + dur + offlineTag);
        MusicRepository.loadArtwork(t.artworkUrl, h.art);

        boolean isFav = favIds.contains(t.id);
        h.fav.setImageResource(isFav ? android.R.drawable.btn_star_big_on : android.R.drawable.btn_star_big_off);
        h.fav.setOnClickListener(v -> listener.onToggleFav(t));
        h.dl.setOnClickListener(v -> listener.onDownload(t));
        h.itemView.setOnClickListener(v -> listener.onPlay(t, pos));
    }

    @Override
    public int getItemCount() {
        return items.size();
    }

    static class VH extends RecyclerView.ViewHolder {
        ImageView art;
        TextView title, sub;
        ImageButton fav, dl;

        VH(@NonNull View v) {
            super(v);
            art = v.findViewById(R.id.trackArtwork);
            title = v.findViewById(R.id.trackTitle);
            sub = v.findViewById(R.id.trackSubtitle);
            fav = v.findViewById(R.id.trackFavBtn);
            dl = v.findViewById(R.id.trackDownloadBtn);
        }
    }
}
