package com.apli.chat;

import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.View;
import android.view.Window;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * Regla general: ningún chat (WA/IG/FB/…) debajo de status bar ni de los 3 botones.
 * En API 35 usamos opt-out edge-to-edge (values-v35) + decorFits=true.
 * Además inyectamos CSS vars por si la web remota necesita respaldo.
 */
public class MainActivity extends BridgeActivity {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private int pushAttempts = 0;

    private final Runnable pushLoop =
        new Runnable() {
            @Override
            public void run() {
                bindAndPush();
                pushAttempts++;
                if (pushAttempts < 24) {
                    handler.postDelayed(this, 400);
                }
            }
        };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, true);

        window.setStatusBarColor(Color.WHITE);
        window.setNavigationBarColor(Color.WHITE);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
            controller.show(WindowInsetsCompat.Type.systemBars());
        }

        pushAttempts = 0;
        handler.post(pushLoop);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            private boolean busy = false;

            @Override
            public void handleOnBackPressed() {
                if (busy) return;
                WebView webView = null;
                try {
                    if (getBridge() != null) webView = getBridge().getWebView();
                } catch (Exception ignored) {
                }
                if (webView == null) {
                    finish();
                    return;
                }
                busy = true;
                webView.evaluateJavascript(
                    "(function(){try{return window.__apliAndroidBack&&window.__apliAndroidBack()?'1':'0';}catch(e){return '0';}})()",
                    value -> runOnUiThread(() -> {
                        busy = false;
                        boolean handled = value != null && value.contains("1");
                        if (!handled) finish();
                    })
                );
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        pushAttempts = 0;
        handler.removeCallbacks(pushLoop);
        handler.post(pushLoop);
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(pushLoop);
        super.onDestroy();
    }

    private void bindAndPush() {
        final WebView webView;
        WebView wv = null;
        try {
            if (getBridge() != null) wv = getBridge().getWebView();
        } catch (Exception ignored) {
        }
        webView = wv;

        View content = findViewById(android.R.id.content);
        if (content != null) {
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
                Insets bars =
                    insets.getInsets(
                        WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout()
                    );
                pushCss(webView, bars.top, bars.bottom, bars.left, bars.right, bars.top <= 8 && bars.bottom <= 8);
                return insets;
            });
            ViewCompat.requestApplyInsets(content);
        }

        pushCss(webView, 0, 0, 0, 0, true);
    }

    private void pushCss(
        WebView webView,
        int topPx,
        int bottomPx,
        int leftPx,
        int rightPx,
        boolean systemFits
    ) {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        float density = dm != null && dm.density > 0 ? dm.density : 3f;

        float topDp = systemFits ? 0f : Math.max(topPx / density, 48f);
        float bottomDp = systemFits ? 0f : Math.max(bottomPx / density, 56f);
        float leftDp = Math.max(0f, leftPx / density);
        float rightDp = Math.max(0f, rightPx / density);

        String js =
            "(function(){try{"
                + "var d=document.documentElement;"
                + "d.classList.add('apli-native');"
                + "d.setAttribute('data-apli-system-fit','"
                + (systemFits ? "1" : "0")
                + "');"
                + "d.style.setProperty('--apli-inset-top','"
                + topDp
                + "px');"
                + "d.style.setProperty('--apli-inset-bottom','"
                + bottomDp
                + "px');"
                + "d.style.setProperty('--apli-inset-left','"
                + leftDp
                + "px');"
                + "d.style.setProperty('--apli-inset-right','"
                + rightDp
                + "px');"
                + "if(document.body)document.body.classList.add('apli-native');"
                + "}catch(e){}})();";

        if (webView != null) {
            try {
                webView.evaluateJavascript(js, null);
            } catch (Exception ignored) {
            }
        }
    }
}
