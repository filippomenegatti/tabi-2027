package app.tabi.suica

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.tech.NfcF
import android.os.Bundle
import android.os.Message
import android.provider.MediaStore
import android.provider.Settings
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject

/**
 * Hosts the Tabi web app and adds what a browser cannot do: reading a FeliCa Suica card.
 * The page talks to this class through window.TabiNative (see views.js / app.js) and receives
 * results through window.onTabiSuica(message).
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private var adapter: NfcAdapter? = null
    private var scanning = false
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var geoCallback: GeolocationPermissions.Callback? = null
    private var geoOrigin: String? = null

    companion object {
        const val HOME = "https://filippomenegatti.github.io/tabi-2027/"
        const val REQ_FILE = 1
        const val REQ_LOCATION = 2
        private val FLAGS = NfcAdapter.FLAG_READER_NFC_A or NfcAdapter.FLAG_READER_NFC_B or
            NfcAdapter.FLAG_READER_NFC_F or NfcAdapter.FLAG_READER_NFC_V or NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK
    }

    // Only Tabi's own pages, not the other apps on the same github.io host. WebView URLs are already normalized,
    // so comparing with HOME (which ends with a slash) also settles scheme and host.
    private fun isTabi(url: String?) = url != null && url.startsWith(HOME)

    // Whether the page now in the WebView is Tabi. The bridge does nothing for any other page.
    @Volatile private var onTabi = false

    private fun openExternal(url: String?) {
        if (url.isNullOrBlank() || url == "about:blank") return
        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } catch (_: Exception) {}
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        actionBar?.hide()
        adapter = NfcAdapter.getDefaultAdapter(this)
        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#151c27"))
        window.statusBarColor = Color.parseColor("#151c27")
        window.navigationBarColor = Color.parseColor("#151c27")
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            setSupportMultipleWindows(true) // Tabi links use target=_blank
        }
        web.addJavascriptInterface(Bridge(), "TabiNative") // registered before loading, so the page sees it at startup
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (isTabi(request.url.toString())) return false
                openExternal(request.url.toString())
                return true
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) { onTabi = isTabi(url) }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(w: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = cb
                return try {
                    startActivityForResult(params.createIntent(), REQ_FILE); true
                } catch (_: Exception) { fileCallback = null; false }
            }

            override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
                val temp = WebView(this@MainActivity)
                var done = false
                val handle = { url: String? -> if (!done) { done = true; openExternal(url); temp.stopLoading(); temp.destroy() } }
                temp.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { handle(r.url.toString()); return true }
                    override fun onPageStarted(v: WebView, url: String?, favicon: android.graphics.Bitmap?) { handle(url) }
                }
                (resultMsg.obj as WebView.WebViewTransport).webView = temp
                resultMsg.sendToTarget()
                return true
            }

            // WebView shows no dialogs by itself: without these, confirm() silently answers "no".
            override fun onJsAlert(view: WebView, url: String, msg: String, result: android.webkit.JsResult): Boolean {
                android.app.AlertDialog.Builder(this@MainActivity).setMessage(msg).setCancelable(false)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }.show()
                return true
            }

            override fun onJsConfirm(view: WebView, url: String, msg: String, result: android.webkit.JsResult): Boolean {
                android.app.AlertDialog.Builder(this@MainActivity).setMessage(msg).setCancelable(false)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }.show()
                return true
            }

            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false)
                } else {
                    geoCallback = callback; geoOrigin = origin
                    requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), REQ_LOCATION)
                }
            }
        }
        setContentView(web)
        if (savedInstanceState != null) web.restoreState(savedInstanceState) else web.loadUrl(HOME)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        if (scanning) enableReader()
    }

    override fun onPause() {
        super.onPause()
        adapter?.disableReaderMode(this)
    }

    @Deprecated("Kept to avoid an AndroidX dependency")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    @Deprecated("Kept to avoid an AndroidX dependency")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_FILE) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_LOCATION) {
            geoCallback?.invoke(geoOrigin, grantResults.any { it == PackageManager.PERMISSION_GRANTED }, false)
            geoCallback = null
        }
    }

    // ---- Suica scanning -------------------------------------------------------------------

    private fun send(obj: JSONObject) {
        runOnUiThread { web.evaluateJavascript("window.onTabiSuica&&window.onTabiSuica($obj)", null) }
    }
    private fun message(type: String, text: String) = send(JSONObject().put("type", type).put("text", text))

    private fun enableReader() {
        val nfc = adapter ?: return
        if (nfc.isEnabled) nfc.enableReaderMode(this, { tag -> read(tag) }, FLAGS, null)
    }

    private fun startScan() {
        val nfc = adapter
        when {
            nfc == null -> message("error", "Questo telefono non ha NFC.")
            !nfc.isEnabled -> {
                message("error", "NFC disattivato: attivalo e riprova.")
                startActivity(Intent(Settings.ACTION_NFC_SETTINGS))
            }
            else -> {
                scanning = true
                enableReader()
                message("status", "Appoggia la Suica al centro del retro del telefono e tienila ferma.")
            }
        }
    }

    private fun stopScan() {
        scanning = false
        adapter?.disableReaderMode(this)
    }

    // Runs on a binder thread: only talk to the card here.
    private fun read(tag: Tag) {
        val nfcF = NfcF.get(tag)
        if (nfcF == null) { message("status", "Questa carta non è FeliCa (NFC-F): non è una Suica. Riprova con la Suica."); return }
        try {
            nfcF.connect()
            nfcF.timeout = 3000
            val blocks = ArrayList<ByteArray>()
            for (range in listOf(0..9, 10..19)) {
                blocks += FeliCa.parseReadResponse(nfcF.transceive(FeliCa.readCommand(tag.id, FeliCa.SERVICE_HISTORY, range)))
            }
            val json = SuicaHistory.toJson(SuicaHistory.parse(blocks), tag.id.joinToString("") { "%02X".format(it) })
            runOnUiThread { stopScan() }
            send(JSONObject(json).put("type", "result"))
        } catch (e: FeliCaException) {
            message("status", e.message ?: "Lettura non riuscita.")
        } catch (e: Throwable) {
            message("status", "Lettura non riuscita: tieni la carta ferma e riprova. (${e.javaClass.simpleName})")
        } finally {
            try { nfcF.close() } catch (_: Exception) {}
        }
    }

    inner class Bridge {
        @JavascriptInterface fun startSuicaScan() { if (onTabi) runOnUiThread { startScan() } }
        @JavascriptInterface fun stopSuicaScan() { runOnUiThread { stopScan() } }

        /** Saves a text file (backup) into Downloads. Returns true on success. */
        @JavascriptInterface fun saveFile(name: String, text: String): Boolean = if (!onTabi) false else try {
            val safe = name.replace(Regex("[^A-Za-z0-9._-]"), "_").take(80).ifBlank { "tabi-backup.json" }
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, safe)
                put(MediaStore.Downloads.MIME_TYPE, "application/json")
                put(MediaStore.Downloads.RELATIVE_PATH, "Download")
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)!!
            contentResolver.openOutputStream(uri)!!.use { it.write(text.toByteArray()) }
            runOnUiThread { Toast.makeText(this@MainActivity, "Salvato in Download: $safe", Toast.LENGTH_LONG).show() }
            true
        } catch (_: Exception) { false }
    }
}
