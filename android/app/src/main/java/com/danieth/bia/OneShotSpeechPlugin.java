package com.danieth.bia;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.Locale;

/**
 * Dictado puntual (one-shot) de una sola frase para elegir ejercicios por voz en Android.
 * Devuelve hasta 5 hipótesis ordenadas y se cierra al instante (sin bucles ni pitidos repetidos).
 */
@CapacitorPlugin(
    name = "OneShotSpeech",
    permissions = {
        @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone")
    }
)
public class OneShotSpeechPlugin extends Plugin {
    private SpeechRecognizer recognizer;
    private PluginCall pendingCall;
    private boolean listening = false;
    private int sessionSeq = 0;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", SpeechRecognizer.isRecognitionAvailable(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void listenOnce(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("Este teléfono no tiene servicio de reconocimiento de voz disponible.");
            return;
        }
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermissionCallback");
            return;
        }
        startListening(call);
    }

    @PermissionCallback
    private void micPermissionCallback(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            call.reject("Permite el micrófono para dictar ejercicios.");
            return;
        }
        startListening(call);
    }

    private void startListening(PluginCall call) {
        String lang = call.getString("lang", "es");
        String tag = resolveSpanishTag(lang);

        getActivity().runOnUiThread(() -> {
            cancelActiveLocked(true);
            int seq = ++sessionSeq;
            pendingCall = call;
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    if (seq != sessionSeq) return;
                    notifyListeners("speechReady", new JSObject());
                }

                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}

                @Override
                public void onPartialResults(Bundle partialResults) {
                    if (seq != sessionSeq) return;
                    ArrayList<String> matches = partialResults != null
                        ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                    if (matches != null && !matches.isEmpty() && matches.get(0) != null) {
                        JSObject data = new JSObject();
                        data.put("text", matches.get(0).trim());
                        notifyListeners("speechPartial", data);
                    }
                }

                @Override
                public void onResults(Bundle results) {
                    if (seq != sessionSeq) return;
                    listening = false;
                    PluginCall target = pendingCall;
                    pendingCall = null;
                    destroyRecognizerLocked();
                    if (target == null) return;

                    JSArray arr = new JSArray();
                    ArrayList<String> matches = results != null
                        ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                    if (matches != null) {
                        for (String m : matches) {
                            if (m != null && !m.trim().isEmpty()) arr.put(m.trim());
                        }
                    }
                    JSObject ret = new JSObject();
                    ret.put("results", arr);
                    ret.put("cancelled", false);
                    target.resolve(ret);
                }

                @Override
                public void onError(int error) {
                    if (seq != sessionSeq) return;
                    listening = false;
                    PluginCall target = pendingCall;
                    pendingCall = null;
                    destroyRecognizerLocked();
                    if (target == null) return;

                    if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                        JSObject ret = new JSObject();
                        ret.put("results", new JSArray());
                        ret.put("cancelled", false);
                        ret.put("noSpeech", true);
                        target.resolve(ret);
                        return;
                    }
                    target.reject(errorMessage(error));
                }

                @Override public void onEvent(int eventType, Bundle params) {}
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, tag);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, tag);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());

            try {
                listening = true;
                recognizer.startListening(intent);
            } catch (Exception e) {
                listening = false;
                pendingCall = null;
                destroyRecognizerLocked();
                call.reject("No se pudo abrir el micrófono.");
            }
        });
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            cancelActiveLocked(true);
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> cancelActiveLocked(false));
        }
        super.handleOnDestroy();
    }

    private void cancelActiveLocked(boolean resolvePending) {
        sessionSeq++;
        PluginCall prev = pendingCall;
        pendingCall = null;
        destroyRecognizerLocked();
        if (resolvePending && prev != null) {
            JSObject ret = new JSObject();
            ret.put("results", new JSArray());
            ret.put("cancelled", true);
            prev.resolve(ret);
        }
    }

    private void destroyRecognizerLocked() {
        if (recognizer == null) return;
        boolean wasListening = listening;
        listening = false;
        try {
            recognizer.setRecognitionListener(null);
            if (wasListening) recognizer.cancel();
            recognizer.destroy();
        } catch (Exception ignored) {
        }
        recognizer = null;
    }

    private static String resolveSpanishTag(String lang) {
        Locale def = Locale.getDefault();
        if (def != null && "es".equalsIgnoreCase(def.getLanguage())) {
            String tag = def.toLanguageTag();
            if (tag != null && !tag.isEmpty()) return tag;
        }
        return (lang != null && !lang.isEmpty() && lang.contains("-")) ? lang : "es-ES";
    }

    private static String errorMessage(int code) {
        switch (code) {
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Permite el micrófono para dictar ejercicios.";
            case SpeechRecognizer.ERROR_AUDIO:
                return "No se pudo capturar audio del micrófono.";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Sin conexión para reconocer la voz. Elígelo de la lista.";
            default:
                return "No se pudo escuchar el ejercicio. Intenta de nuevo.";
        }
    }
}
