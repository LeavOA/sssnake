package games.sssnake.adventure;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public final class MainActivity extends Activity {
    private WebView game;
    private final Updates updates = new Updates(this);

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // The responsive player cards use a fractional em as their drawing unit.
        settings.setMinimumFontSize(0);
        settings.setMinimumLogicalFontSize(0);
        // Early WebViews can paint both canvas buffers but composite empty
        // layers. Select the software compositor before either canvas exists.
        String agent = settings.getUserAgentString();
        if (agent.matches(".*Chrome/[4-6][0-9]\\..*")) {
            game.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        }
        settings.setAllowFileAccess(false); // Bundled android_asset files remain accessible.
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMediaPlaybackRequiresUserGesture(false); // Boss clips start during play.
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return true;
            }
        });
        setContentView(game);
        if (saved != null) updates.hebrew = saved.getBoolean("updateHebrew");
        game.addJavascriptInterface(updates, "SssnakeUpdates");
        game.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putBoolean("updateHebrew", updates.hebrew);
        super.onSaveInstanceState(state);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == Updates.INSTALL_PERMISSION) updates.install(false);
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) game.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }

    @Override public void onBackPressed() {
        game.evaluateJavascript("window.gameBack && window.gameBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override protected void onPause() {
        game.evaluateJavascript("window.interrupt && window.interrupt()", null);
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }

    @Override protected void onDestroy() {
        updates.close();
        game.destroy();
        super.onDestroy();
    }
}
