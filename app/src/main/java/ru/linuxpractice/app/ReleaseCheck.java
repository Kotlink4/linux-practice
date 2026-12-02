package ru.linuxpractice.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class ReleaseCheck {
    private static final Pattern REPOSITORY = Pattern.compile("[a-zA-Z0-9][a-zA-Z0-9-]{0,38}/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}");
    private static final Pattern VERSION = Pattern.compile("v?[0-9]{1,6}(\\.[0-9]{1,6}){1,2}");
    private static final int MAX_BYTES = 1024 * 1024;

    static final class Result {
        final String version;
        final String download;
        Result(String version, String download) {
            this.version = version;
            this.download = download;
        }
    }

    static Result latest(String repo, String installed) throws IOException, JSONException {
        if (!REPOSITORY.matcher(repo).matches()) throw new IOException("Invalid repository");
        URL url = new URL("https://api.github.com/repos/" + repo + "/releases/latest");
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(8000);
        connection.setReadTimeout(8000);
        connection.setRequestProperty("Accept", "application/vnd.github+json");
        connection.setRequestProperty("User-Agent", "LinuxPractice-Android");
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Release not available");
            try (InputStream input = connection.getInputStream()) {
                byte[] buffer = new byte[4096];
                ByteArrayOutputStream output = new ByteArrayOutputStream();
                for (int count; (count = input.read(buffer)) != -1;) {
                    if (output.size() + count > MAX_BYTES) throw new IOException("Release metadata too large");
                    output.write(buffer, 0, count);
                }
                return parse(repo, installed, new JSONObject(output.toString(StandardCharsets.UTF_8.name())));
            }
        } finally {
            connection.disconnect();
        }
    }

    static Result parse(String repo, String installed, JSONObject release) throws IOException, JSONException {
        String tag = release.getString("tag_name");
        if (release.optBoolean("draft") || release.optBoolean("prerelease") ||
            !VERSION.matcher(tag).matches() || !VERSION.matcher(installed).matches()) {
            throw new IOException("Unsupported release version");
        }
        if (!newer(tag, installed)) return null;
        String version = tag.startsWith("v") ? tag.substring(1) : tag;
        String filename = "LinuxPractice-" + version + ".apk";
        String expected = "https://github.com/" + repo + "/releases/download/" + tag + "/" + filename;
        JSONArray assets = release.getJSONArray("assets");
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.getJSONObject(i);
            if (filename.equals(asset.optString("name")) && "uploaded".equals(asset.optString("state")) &&
                expected.equals(asset.optString("browser_download_url"))) return new Result(version, expected);
        }
        throw new IOException("Matching APK is missing");
    }

    static boolean newer(String candidate, String installed) {
        String[] parts = candidate.replaceFirst("^v", "").split("\\.");
        String[] current = installed.replaceFirst("^v", "").split("\\.");
        for (int i = 0; i < Math.max(parts.length, current.length); i++) {
            int left = i < parts.length ? Integer.parseInt(parts[i]) : 0;
            int right = i < current.length ? Integer.parseInt(current[i]) : 0;
            if (left != right) return left > right;
        }
        return false;
    }
}
