package com.tabi.travel;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FelicaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
