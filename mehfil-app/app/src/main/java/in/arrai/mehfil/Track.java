package in.arrai.mehfil;

import org.json.JSONObject;

public class Track {
    public String id;
    public String title;
    public String artist;
    public String album;
    public int durationSec;
    public String artworkUrl;
    public String streamUrl;
    public String localPath;

    public Track() {}

    public Track(String id, String title, String artist, String album, int durationSec, String artworkUrl, String streamUrl) {
        this.id = id;
        this.title = title;
        this.artist = artist;
        this.album = album;
        this.durationSec = durationSec;
        this.artworkUrl = artworkUrl;
        this.streamUrl = streamUrl;
    }

    public String getPlayableUrl() {
        return (localPath != null && !localPath.isEmpty()) ? localPath : streamUrl;
    }

    public JSONObject toJson() {
        JSONObject o = new JSONObject();
        try {
            o.put("id", id != null ? id : "");
            o.put("title", title != null ? title : "Untitled");
            o.put("artist", artist != null ? artist : "Artist");
            o.put("album", album != null ? album : "");
            o.put("durationSec", durationSec);
            o.put("artworkUrl", artworkUrl != null ? artworkUrl : "");
            o.put("streamUrl", streamUrl != null ? streamUrl : "");
            o.put("localPath", localPath != null ? localPath : "");
        } catch (Exception ignored) {}
        return o;
    }

    public static Track fromJson(JSONObject o) {
        if (o == null) return null;
        Track t = new Track(
                o.optString("id", ""),
                o.optString("title", "Untitled"),
                o.optString("artist", "Artist"),
                o.optString("album", ""),
                o.optInt("durationSec", 0),
                o.optString("artworkUrl", ""),
                o.optString("streamUrl", "")
        );
        t.localPath = o.optString("localPath", "");
        return t;
    }
}
