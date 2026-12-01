package com.tabi.travel;

import android.app.Activity;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.tech.NfcF;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.util.Arrays;

// Lettura FeliCa (Suica/Pasmo/ICOCA): storico a servizio 0x090F, Read Without Encryption, nessuna autenticazione.
@CapacitorPlugin(name = "Felica")
public class FelicaPlugin extends Plugin {
    private static final int SCAN_TIMEOUT_MS = 30000;
    private static final int HISTORY_BLOCKS = 20;
    private final Handler main = new Handler(Looper.getMainLooper());
    private PluginCall pending;
    private Runnable timeout;

    @PluginMethod
    public void status(PluginCall call) {
        NfcAdapter a = NfcAdapter.getDefaultAdapter(getContext());
        JSObject r = new JSObject();
        r.put("supported", a != null);
        r.put("enabled", a != null && a.isEnabled());
        call.resolve(r);
    }

    @PluginMethod
    public void scan(PluginCall call) {
        Activity activity = getActivity();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null || !adapter.isEnabled()) {
            call.reject("NFC non disponibile o disattivato");
            return;
        }
        finish(null, "Lettura annullata");
        pending = call;
        timeout = () -> finish(null, "Nessuna carta rilevata: riprova");
        main.postDelayed(timeout, SCAN_TIMEOUT_MS);
        activity.runOnUiThread(() -> adapter.enableReaderMode(
            activity,
            this::onTag,
            NfcAdapter.FLAG_READER_NFC_F | NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK,
            null));
    }

    private void onTag(Tag tag) {
        NfcF nfcf = NfcF.get(tag);
        if (nfcf == null) {
            finish(null, "Carta non FeliCa");
            return;
        }
        try {
            nfcf.connect();
            nfcf.setTimeout(2000);
            byte[] idm = tag.getId();
            JSArray blocks = new JSArray();
            for (int start = 0; start < HISTORY_BLOCKS; start += 10) {
                byte[] data = readBlocks(nfcf, idm, start, 10);
                for (int i = 0; i + 16 <= data.length; i += 16) {
                    blocks.put(hex(Arrays.copyOfRange(data, i, i + 16)));
                }
            }
            JSObject r = new JSObject();
            r.put("idm", hex(idm));
            r.put("blocks", blocks);
            finish(r, null);
        } catch (Exception e) {
            finish(null, "Lettura non riuscita: tieni la carta ferma sul retro del telefono");
        } finally {
            try { nfcf.close(); } catch (IOException ignored) { }
        }
    }

    private byte[] readBlocks(NfcF nfcf, byte[] idm, int start, int count) throws IOException {
        byte[] cmd = new byte[14 + 2 * count];
        cmd[0] = (byte) cmd.length;
        cmd[1] = 0x06;
        System.arraycopy(idm, 0, cmd, 2, 8);
        cmd[10] = 1;
        cmd[11] = 0x0F;
        cmd[12] = 0x09;
        cmd[13] = (byte) count;
        for (int i = 0; i < count; i++) {
            cmd[14 + 2 * i] = (byte) 0x80;
            cmd[15 + 2 * i] = (byte) (start + i);
        }
        byte[] res = nfcf.transceive(cmd);
        if (res.length < 13 || res[1] != 0x07 || res[10] != 0 || res[11] != 0) {
            throw new IOException("Risposta FeliCa non valida");
        }
        int n = res[12] & 0xFF;
        return Arrays.copyOfRange(res, 13, Math.min(res.length, 13 + 16 * n));
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }

    private synchronized void finish(JSObject ok, String error) {
        if (timeout != null) main.removeCallbacks(timeout);
        timeout = null;
        Activity activity = getActivity();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter != null && activity != null) {
            activity.runOnUiThread(() -> { try { adapter.disableReaderMode(activity); } catch (Exception ignored) { } });
        }
        PluginCall call = pending;
        pending = null;
        if (call == null) return;
        if (ok != null) call.resolve(ok); else call.reject(error);
    }

    @Override
    protected void handleOnPause() {
        finish(null, "Lettura interrotta");
    }
}
