package ru.linuxpractice.app;

import android.app.Activity;
import android.os.Bundle;
import android.content.res.Configuration;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.app.AlertDialog;
import android.net.Uri;
import android.webkit.*;
import android.view.WindowInsets;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public final class MainActivity extends Activity {
    private android.widget.FrameLayout container;
    private WebView page;
    private final ExecutorService updates = Executors.newSingleThreadExecutor();
    private boolean checkingUpdate;
    private boolean manualUpdateRequested;
    private boolean startupCheckPending;
    private boolean foreground;


    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        startupCheckPending = state == null;
        page = new WebView(this);
        container = new android.widget.FrameLayout(this);
        container.addView(page, new android.widget.FrameLayout.LayoutParams(-1, -1));
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            container.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(container);
        container.requestApplyInsets();
        page.getSettings().setJavaScriptEnabled(true);
        page.getSettings().setDomStorageEnabled(true);
        page.getSettings().setAllowContentAccess(false);
        page.getSettings().setBlockNetworkLoads(true);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return true; }
        });

        page.addJavascriptInterface(new Appearance(), "Appearance");
        page.addJavascriptInterface(new Updates(), "Updates");
        page.loadUrl("file:///android_asset/index.html");
    }

    public final class Updates {
        @JavascriptInterface public void check() {
            runOnUiThread(() -> checkForUpdate(true));
        }
    }

    private void checkForUpdate(boolean manual) {
        if (isFinishing() || isDestroyed()) return;
        manualUpdateRequested |= manual;
        if (checkingUpdate) return;
        checkingUpdate = true;
        updates.execute(() -> {
            ReleaseCheck.Result release = null;
            String message;
            try (BufferedReader config = new BufferedReader(new InputStreamReader(
                getAssets().open("github-release.txt"), StandardCharsets.UTF_8))) {
                String repo = config.readLine();
                if (repo == null || repo.trim().isEmpty()) throw new IOException();
                String version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
                release = ReleaseCheck.latest(repo.trim(), version);
                message = release == null ? "Установлена актуальная версия." : "Доступна версия " + release.version + ".";
            } catch (java.io.FileNotFoundException e) {
                message = "Канал обновлений для этой сборки ещё не настроен.";
            } catch (Exception e) {
                message = "Не удалось проверить обновления. Проверьте подключение и повторите попытку.";
            }
            ReleaseCheck.Result result = release;
            String status = message;
            runOnUiThread(() -> showUpdate(status, result));
        });
    }

    private void showUpdate(String message, ReleaseCheck.Result release) {
        checkingUpdate = false;
        boolean manual = manualUpdateRequested;
        manualUpdateRequested = false;
        if (!foreground || isFinishing() || isDestroyed() || (release == null && !manual)) return;
        AlertDialog.Builder dialog = new AlertDialog.Builder(this).setTitle("Обновления").setMessage(message);
        if (release == null) dialog.setPositiveButton("ОК", null);
        else dialog.setNegativeButton("Позже", null).setPositiveButton("Скачать APK", (view, which) -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(release.download)));
            } catch (ActivityNotFoundException e) {
                new AlertDialog.Builder(this).setMessage("Не удалось открыть ссылку на APK.")
                    .setPositiveButton("ОК", null).show();
            }
        });
        dialog.show();
    }

    public final class Appearance {
        @JavascriptInterface public void setBarTheme(boolean dark, String background) {
            if (background == null || !background.matches("#[0-9a-fA-F]{6}")) return;
            runOnUiThread(() -> {
                int color = android.graphics.Color.parseColor(background);
                container.setBackgroundColor(color);
                if (android.os.Build.VERSION.SDK_INT >= 30) {
                    android.view.WindowInsetsController controller = getWindow().getInsetsController();
                    int flags = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    if (controller != null) controller.setSystemBarsAppearance(dark ? 0 : flags, flags);
                } else {
                    getWindow().setStatusBarColor(color);
                    getWindow().setNavigationBarColor(color);
                    getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
                        android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                }
            });
        }
        @JavascriptInterface public boolean systemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }
    }

    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        if (page != null) page.evaluateJavascript("window.refreshTheme && window.refreshTheme()", null);
        if (startupCheckPending) {
            startupCheckPending = false;
            checkForUpdate(false);
        }
    }

    @Override protected void onPause() {
        foreground = false;
        super.onPause();
    }

    @Override public void onBackPressed() {
        if (page.canGoBack()) page.goBack(); else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        updates.shutdownNow();
        page.removeJavascriptInterface("Updates");
        super.onDestroy();
    }
}
