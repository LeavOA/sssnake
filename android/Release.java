package games.sssnake.adventure;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// Only the stable release of this repository, never a URL supplied by the WebView.
final class Release {
    private static final String REPO = "LeavOA/sssnake";
    private static final String LATEST = "https://api.github.com/repos/" + REPO + "/releases/latest";
    final String version;
    private final int size;
    private final String digest;

    private Release(String version, int size, String digest) {
        this.version = version;
        this.size = size;
        this.digest = digest;
    }

    static Release latest() throws IOException, JSONException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        fetch(LATEST, out, 512 * 1024);
        return parse(new JSONObject(out.toString("UTF-8")));
    }

    static Release parse(JSONObject release) throws JSONException, IOException {
        String tag = release.getString("tag_name");
        if (!tag.matches("v[0-9]{1,6}(\\.[0-9]{1,6}){1,2}") || release.getBoolean("draft")
                || release.getBoolean("prerelease")) throw new IOException("Not a stable release");
        JSONArray assets = release.getJSONArray("assets");
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.getJSONObject(i);
            if (!"Sssnake.apk".equals(asset.getString("name"))) continue;
            long size = asset.getLong("size");
            String hash = asset.getString("digest");
            if (size > 0 && size <= 32 * 1024 * 1024 && hash.matches("sha256:[0-9a-f]{64}")) {
                return new Release(tag.substring(1), (int) size, hash.substring(7));
            }
        }
        throw new IOException("Missing verified release APK");
    }

    boolean newerThan(String installed) {
        String[] a = version.split("\\."), b = installed.split("\\.");
        for (int i = 0; i < Math.max(a.length, b.length); i++) {
            int x = i < a.length ? Integer.parseInt(a[i]) : 0;
            int y = i < b.length ? Integer.parseInt(b[i]) : 0;
            if (x != y) return x > y;
        }
        return false;
    }

    void download(File target) throws IOException, NoSuchAlgorithmException {
        String url = "https://github.com/" + REPO + "/releases/download/v" + version + "/Sssnake.apk";
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        try (DigestOutputStream out = new DigestOutputStream(new FileOutputStream(target), sha)) {
            fetch(url, out, size);
        }
        byte[] actual = sha.digest();
        if (target.length() != size) throw new IOException("Incomplete APK");
        for (int i = 0; i < actual.length; i++) {
            if ((actual[i] & 255) != Integer.parseInt(digest.substring(i*2, i*2+2), 16)) {
                throw new IOException("APK checksum mismatch");
            }
        }
    }

    private static void fetch(String address, OutputStream out, int limit) throws IOException {
        URL url = new URL(address);
        for (int hop = 0; hop < 4; hop++) {
            HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(20000);
            connection.setRequestProperty("User-Agent", "Sssnake-Android");
            try {
                int status = connection.getResponseCode();
                if (status == 302 || status == 307) {
                    String location = connection.getHeaderField("Location");
                    if (location == null) throw new IOException("Missing redirect");
                    url = new URL(url, location);
                    if (!"https".equals(url.getProtocol()) || !"release-assets.githubusercontent.com".equals(url.getHost())) {
                        throw new IOException("Unexpected download host");
                    }
                    continue;
                }
                if (status != 200) throw new IOException("GitHub returned " + status);
                try (InputStream in = connection.getInputStream()) {
                    byte[] buffer = new byte[16384];
                    int count;
                    while ((count = in.read(buffer)) != -1) {
                        limit -= count;
                        if (limit < 0) throw new IOException("Response too large");
                        out.write(buffer, 0, count);
                    }
                }
                return;
            } finally {
                connection.disconnect();
            }
        }
        throw new IOException("Too many redirects");
    }
}
