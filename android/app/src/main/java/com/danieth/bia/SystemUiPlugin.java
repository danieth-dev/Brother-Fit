package com.danieth.bia;

import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Sincroniza los iconos de la barra de estado/navegación y el fondo del WebView
 * con el modo claro u oscuro elegido por el atleta en Bía.
 */
@CapacitorPlugin(name = "SystemUi")
public class SystemUiPlugin extends Plugin {
    private static final int DARK_BG = Color.parseColor("#07080A");
    private static final int LIGHT_BG = Color.parseColor("#EDF0F5");

    public static void applyToActivity(MainActivity activity, boolean light) {
        if (activity == null) return;
        Window window = activity.getWindow();
        if (window != null) {
            WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(window, window.getDecorView());
            ctrl.setAppearanceLightStatusBars(light);
            ctrl.setAppearanceLightNavigationBars(light);
        }
        if (activity.getBridge() != null && activity.getBridge().getWebView() != null) {
            activity.getBridge().getWebView().setBackgroundColor(light ? LIGHT_BG : DARK_BG);
        }
    }

    @PluginMethod
    public void setAppearance(PluginCall call) {
        boolean light = Boolean.TRUE.equals(call.getBoolean("light", false));
        if (getActivity() instanceof MainActivity) {
            getActivity().runOnUiThread(() -> {
                applyToActivity((MainActivity) getActivity(), light);
                call.resolve();
            });
            return;
        }
        call.resolve();
    }
}
