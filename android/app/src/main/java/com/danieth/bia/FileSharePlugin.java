package com.danieth.bia;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Comparte archivos de respaldo (.json / .csv) usando el FileProvider nativo de Android,
 * evitando que <a download href="blob:..."> falle silenciosamente dentro de WebView.
 */
@CapacitorPlugin(name = "FileShare")
public class FileSharePlugin extends Plugin {

    @PluginMethod
    public void shareTextFile(PluginCall call) {
        String rawName = call.getString("filename", "respaldo-bia.json");
        String mimeType = call.getString("mimeType", "application/json");
        String content = call.getString("content", "");
        String title = call.getString("title", "Bía");
        String text = call.getString("text", "");

        if (content == null || content.isEmpty()) {
            call.reject("El archivo está vacío.");
            return;
        }

        String safeName = sanitizeFilename(rawName);
        Context ctx = getContext();
        try {
            File dir = new File(ctx.getCacheDir(), "exports");
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("No se pudo preparar la carpeta temporal.");
                return;
            }
            cleanupOldExports(dir, safeName);

            File outFile = new File(dir, safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile, false)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
            }

            Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", outFile);
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType(mimeType);
            sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
            if (title != null && !title.isEmpty()) sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            if (text != null && !text.isEmpty()) sendIntent.putExtra(Intent.EXTRA_TEXT, text);
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(sendIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudo abrir la hoja de compartir.");
        }
    }

    private static String sanitizeFilename(String name) {
        String base = new File(name == null ? "respaldo-bia.json" : name).getName();
        String clean = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        return clean.isEmpty() ? "respaldo-bia.json" : clean;
    }

    private static void cleanupOldExports(File dir, String keepName) {
        File[] files = dir.listFiles();
        if (files == null) return;
        for (File f : files) {
            if (!f.getName().equals(keepName)) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        }
    }
}
