package com.danieth.bia;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static volatile boolean inForeground = false;

    public static boolean isInForeground() {
        return inForeground;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RestAlarmPlugin.class);
        registerPlugin(OneShotSpeechPlugin.class);
        registerPlugin(FileSharePlugin.class);
        registerPlugin(SystemUiPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        SystemUiPlugin.applyToActivity(this, false);
    }

    @Override
    public void onResume() {
        super.onResume();
        inForeground = true;
    }

    @Override
    public void onPause() {
        inForeground = false;
        super.onPause();
    }
}
