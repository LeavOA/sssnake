package games.sssnake.adventure;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.IOException;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import org.json.JSONException;

public final class Updates {
    static final int INSTALL_PERMISSION = 41;
    private final Activity activity;
    boolean hebrew;
    private AlertDialog busy;

    Updates(Activity activity) { this.activity = activity; }
    void close() { if (busy != null) busy.dismiss(); }

    private String text(String en, String he) { return hebrew ? he : en; }
    private AlertDialog.Builder dialog(String message) {
        return new AlertDialog.Builder(activity)
            .setTitle(text("Sssnake updates", "עדכונים לנחששש")).setMessage(message);
    }
    private AlertDialog show(AlertDialog.Builder builder) {
        AlertDialog dialog = builder.create();
        dialog.getWindow().getDecorView().setLayoutDirection(hebrew ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        dialog.show();
        return dialog;
    }
    private void message(String en, String he) {
        show(dialog(text(en, he)).setPositiveButton(text("OK", "אישור"), null));
    }
    private void working(String en, String he) {
        busy = show(dialog(text(en, he)).setCancelable(false));
    }
    private boolean done() {
        if (activity.isDestroyed() || activity.isFinishing()) return false;
        busy.dismiss();
        busy = null;
        return true;
    }

    @JavascriptInterface public void check(String lang) {
        activity.runOnUiThread(() -> {
            if (busy != null || activity.isDestroyed() || activity.isFinishing()) return;
            hebrew = "he".equals(lang);
            working("Checking GitHub…", "בודקים אם יש עדכון ב־GitHub…");
            new Thread(() -> {
                try {
                    Release release = Release.latest();
                    PackageInfo current = activity.getPackageManager().getPackageInfo(activity.getPackageName(), PackageManager.GET_SIGNATURES);
                    activity.runOnUiThread(() -> offer(release, current));
                } catch (IOException | JSONException | PackageManager.NameNotFoundException e) {
                    activity.runOnUiThread(() -> {
                        if (done()) message("Could not check GitHub. Try again when online.", "לא ניתן לבדוק עדכונים. נסו שוב כשיש חיבור לאינטרנט.");
                    });
                }
            }).start();
        });
    }

    private void offer(Release release, PackageInfo current) {
        if (!done()) return;
        if (!release.newerThan(current.versionName)) {
            message("You have the latest version (" + current.versionName + ").", "הגרסה שלך מעודכנת (" + current.versionName + ").");
            return;
        }
        show(dialog(text("Download version " + release.version + " from GitHub? Android will ask before installing.",
                "להוריד את גרסה " + release.version + " מ־GitHub? אנדרואיד יבקש אישור לפני ההתקנה."))
            .setNegativeButton(text("Not now", "לא עכשיו"), null)
            .setPositiveButton(text("Download", "הורדה"), (d, which) -> download(release, current)));
    }

    private void download(Release release, PackageInfo current) {
        working("Downloading and checking update…", "מורידים ובודקים את העדכון…");
        new Thread(() -> {
            File apk = UpdateProvider.apk(activity);
            File part = null;
            try {
                part = File.createTempFile("update-", ".apk", activity.getCacheDir());
                release.download(part);
                PackageInfo candidate = activity.getPackageManager().getPackageArchiveInfo(part.getPath(), PackageManager.GET_SIGNATURES);
                if (candidate == null || !current.packageName.equals(candidate.packageName)
                        || !release.version.equals(candidate.versionName) || candidate.versionCode <= current.versionCode
                        || current.signatures == null || current.signatures.length == 0
                        || !Arrays.equals(current.signatures, candidate.signatures) || !part.renameTo(apk)) {
                    throw new IOException("Not a matching signed upgrade");
                }
                activity.runOnUiThread(() -> { if (done()) install(true); });
            } catch (IOException | NoSuchAlgorithmException e) {
                if (part != null) part.delete();
                activity.runOnUiThread(() -> {
                    if (done()) message("Could not download or verify this update. Nothing was installed.", "ההורדה או בדיקת העדכון נכשלה. לא הותקן דבר.");
                });
            }
        }).start();
    }

    void install(boolean requestPermission) {
        try {
            if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
                if (!requestPermission) {
                    message("Installation permission was not granted. Nothing was installed.", "לא ניתן אישור להתקנה. לא הותקן דבר.");
                    return;
                }
                show(dialog(text("Allow Sssnake to install this update? Turn on ‘Allow from this source’ in Android settings, then come back.",
                        "לאפשר לנחששש להתקין את העדכון? הפעילו את האפשרות להתקין ממקור זה בהגדרות אנדרואיד וחזרו למשחק."))
                    .setNegativeButton(text("Cancel", "ביטול"), null)
                    .setPositiveButton(text("Open settings", "פתיחת הגדרות"), (d, which) -> openPermission()));
                return;
            }
            activity.startActivity(new Intent(Intent.ACTION_VIEW)
                .setDataAndType(UpdateProvider.URI, UpdateProvider.MIME)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        } catch (ActivityNotFoundException | SecurityException e) {
            unavailable();
        }
    }
    private void openPermission() {
        try {
            activity.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + activity.getPackageName())), INSTALL_PERMISSION);
        } catch (ActivityNotFoundException | SecurityException e) {
            unavailable();
        }
    }
    private void unavailable() {
        message("Android blocked installation. Check parental controls or device settings.", "אנדרואיד חסם את ההתקנה. בדקו את בקרת ההורים או את הגדרות המכשיר.");
    }
}
