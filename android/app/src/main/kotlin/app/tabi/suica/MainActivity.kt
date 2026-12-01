package app.tabi.suica

import android.app.Activity
import android.content.Intent
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.tech.NfcF
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : Activity() {
    private var adapter: NfcAdapter? = null
    private var json: String? = null
    private lateinit var status: TextView
    private lateinit var balance: TextView
    private lateinit var list: TextView
    private lateinit var save: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        adapter = NfcAdapter.getDefaultAdapter(this)
        val pad = (16 * resources.displayMetrics.density).toInt()
        val column = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad * 2, pad, pad) }
        status = TextView(this).apply { textSize = 18f }
        balance = TextView(this).apply { textSize = 36f; gravity = Gravity.START }
        list = TextView(this).apply { textSize = 14f; typeface = android.graphics.Typeface.MONOSPACE }
        save = Button(this).apply { text = "Salva JSON per Tabi"; isEnabled = false; setOnClickListener { saveJson() } }
        column.addView(status); column.addView(balance); column.addView(save); column.addView(list)
        setContentView(ScrollView(this).apply { addView(column) })
        status.text = "Appoggia la Suica sul retro del telefono."
    }

    override fun onResume() {
        super.onResume()
        val nfc = adapter
        when {
            nfc == null -> status.text = "Questo telefono non ha NFC."
            !nfc.isEnabled -> {
                status.text = "NFC disattivato. Attivalo nelle impostazioni."
                startActivity(Intent(Settings.ACTION_NFC_SETTINGS))
            }
            else -> nfc.enableReaderMode(this, { tag -> read(tag) }, NfcAdapter.FLAG_READER_NFC_A or NfcAdapter.FLAG_READER_NFC_B or NfcAdapter.FLAG_READER_NFC_F or NfcAdapter.FLAG_READER_NFC_V or NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK, null)
        }
    }

    override fun onPause() {
        super.onPause()
        adapter?.disableReaderMode(this)
    }

    // Runs on a binder thread: only talk to the card here, then hand the result to the UI thread.
    private fun read(tag: Tag) {
        val techs = tag.techList.joinToString { it.substringAfterLast('.') }
        val idHex = tag.id.joinToString("") { "%02X".format(it) }
        runOnUiThread { status.text = "Carta rilevata\nTecnologie: $techs\nID: $idHex"; list.text = "" }
        val nfcF = NfcF.get(tag)
        if (nfcF == null) { runOnUiThread { status.append("\nNon è FeliCa (NFC-F): non è una Suica.") }; return }
        try {
            nfcF.connect()
            nfcF.timeout = 3000
            val idm = tag.id
            val blocks = ArrayList<ByteArray>()
            for (range in listOf(0..9, 10..19)) {
                blocks += FeliCa.parseReadResponse(nfcF.transceive(FeliCa.readCommand(idm, FeliCa.SERVICE_HISTORY, range)))
            }
            val reading = SuicaHistory.parse(blocks)
            val out = SuicaHistory.toJson(reading)
            runOnUiThread { show(reading, out) }
        } catch (e: FeliCaException) {
            runOnUiThread { status.append("\n" + e.message) }
        } catch (e: Throwable) {
            runOnUiThread { status.append("\nLettura non riuscita: ${e.javaClass.simpleName}: ${e.message}") }
        } finally {
            try { nfcF.close() } catch (_: Exception) {}
        }
    }

    private fun show(r: SuicaReading, out: String) {
        json = out
        save.isEnabled = true
        status.append("\nLetta: ${r.entries.size} movimenti")
        balance.text = "¥${r.balance}"
        list.text = r.entries.joinToString("\n") { "${it.date} ${if (it.type == "topup") "+" else "-"}${it.amount}  ${it.text}" }
    }

    private fun saveJson() {
        val name = "suica-" + SimpleDateFormat("yyyyMMdd-HHmm", Locale.US).format(Date()) + ".json"
        startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), 1)
    }

    @Deprecated("Kept to avoid an AndroidX dependency")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        val uri = data?.data ?: return
        if (requestCode != 1 || resultCode != RESULT_OK) return
        try {
            contentResolver.openOutputStream(uri)?.use { it.write((json ?: "").toByteArray()) }
            status.text = "File salvato. Importalo in Tabi → Suica → Importa movimenti."
        } catch (e: Exception) {
            status.text = "Salvataggio non riuscito."
        }
    }
}
