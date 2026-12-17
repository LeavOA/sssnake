package games.sssnake.adventure;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;
import java.util.Set;

public final class MainActivity extends Activity {
    private WebView game;
    private final BossVoice voice = new BossVoice();

    // The WebView only loads bundled assets. Keep the bridge limited to short
    // prompts, and discard an old prompt if speech initializes after a pause.
    public final class BossVoice {
        private TextToSpeech engine;
        private boolean ready;
        private String pending;
        private Locale locale;

        @JavascriptInterface public void speak(String text, String lang) {
            if (text == null || text.length() > 120) return;
            runOnUiThread(() -> {
                if (!hasWindowFocus() || isDestroyed()) return;
                pending = text;
                locale = "he".equals(lang) ? new Locale("he", "IL") : Locale.US;
                if (engine == null) {
                    engine = new TextToSpeech(getApplicationContext(), status -> runOnUiThread(() -> {
                        ready = status == TextToSpeech.SUCCESS;
                        readPending();
                    }));
                } else {
                    readPending();
                }
            });
        }

        private void readPending() {
            if (!ready || pending == null || engine == null) return;
            String text = pending;
            pending = null;
            engine.stop();
            Set<Voice> voices = engine.getVoices();
            if (voices == null) return;
            Voice match = null;
            for (Voice v : voices) {
                if (v.isNetworkConnectionRequired() || !v.getLocale().getLanguage().equals(locale.getLanguage())) continue;
                Set<String> features = v.getFeatures();
                if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                match = v;
                if (v.getLocale().equals(locale)) break;
            }
            if (match != null && engine.setVoice(match) == TextToSpeech.SUCCESS) {
                engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "boss");
            }
        }

        @JavascriptInterface public void stop() {
            runOnUiThread(() -> {
                pending = null;
                if (ready && engine != null) engine.stop();
            });
        }

        private void shutdown() {
            pending = null;
            if (engine != null) engine.shutdown();
            engine = null;
        }
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); // Bundled android_asset files remain accessible.
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return true;
            }
        });
        setContentView(game);
        game.addJavascriptInterface(voice, "SssnakeVoice");
        game.loadUrl("file:///android_asset/index.html");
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
        voice.stop();
        game.evaluateJavascript("window.interrupt && window.interrupt()", null);
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }

    @Override protected void onDestroy() {
        voice.shutdown();
        game.destroy();
        super.onDestroy();
    }
}
