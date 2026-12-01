package app.tabi.suica

data class SuicaEntry(val date: String, val type: String, val amount: Int, val text: String)

/** balance: yen on the card now. entries: movements derived from balance differences (newest first). */
data class SuicaReading(val balance: Int, val entries: List<SuicaEntry>, val skipped: Int)

object SuicaHistory {
    private val PURCHASE = setOf(0x46, 0x49, 0x4A, 0x4B)
    // Bus / tram operations: the "station" bytes are not station codes there.
    private val BUS = setOf(0x0D, 0x0F, 0x1F, 0x23)

    private fun label(process: Int) = when (process) {
        0x01 -> "tariffa"
        0x02 -> "ricarica"
        0x03 -> "biglietto"
        0x04 -> "correzione tariffa"
        0x05 -> "uscita corretta"
        in BUS -> "bus"
        0x14 -> "ricarica automatica"
        0x46 -> "acquisto"
        0x49 -> "acquisto"
        else -> "op %02X".format(process)
    }

    private fun u8(b: ByteArray, i: Int) = b[i].toInt() and 0xFF

    /** Blocks come newest first. A block's amount is the balance difference with the next (older) block, so the oldest has none. */
    fun parse(blocks: List<ByteArray>): SuicaReading {
        val used = blocks.takeWhile { b -> b.size == FeliCa.BLOCK_SIZE && b.any { it.toInt() != 0 } }
        if (used.isEmpty()) throw FeliCaException("Nessuna cronologia sulla carta")
        val balance = { b: ByteArray -> u8(b, 10) or (u8(b, 11) shl 8) }
        val entries = ArrayList<SuicaEntry>()
        var skipped = 0
        for (i in 0 until used.size - 1) {
            val b = used[i]
            val delta = balance(b) - balance(used[i + 1])
            if (delta == 0) { skipped++; continue }
            val packed = (u8(b, 4) shl 8) or u8(b, 5)
            val year = 2000 + (packed shr 9)
            val month = (packed shr 5) and 0xF
            val day = packed and 0x1F
            if (month !in 1..12 || day !in 1..31) { skipped++; continue }
            val process = u8(b, 1)
            val seq = (u8(b, 12) shl 16) or (u8(b, 13) shl 8) or u8(b, 14)
            val type = when {
                delta > 0 -> "topup"
                process in PURCHASE -> "purchase"
                else -> "ride"
            }
            val route = if (type == "ride" && process !in BUS) " %02X-%02X>%02X-%02X".format(u8(b, 6), u8(b, 7), u8(b, 8), u8(b, 9)) else ""
            entries.add(SuicaEntry("%04d-%02d-%02d".format(year, month, day), type, Math.abs(delta), "Suica #$seq ${if (type == "topup") "ricarica" else label(process)}$route"))
        }
        return SuicaReading(balance(used[0]), entries, skipped)
    }

    /** JSON in the format accepted by Tabi (Suica > Importa movimenti). */
    fun toJson(r: SuicaReading, cardId: String? = null): String =
        "{" + (if (cardId.isNullOrEmpty()) "" else "\"cardId\":\"${escape(cardId)}\",") + "\"balance\":${r.balance},\"entries\":[" + r.entries.joinToString(",") {
            "{\"date\":\"${it.date}\",\"type\":\"${it.type}\",\"amount\":${it.amount},\"text\":\"${escape(it.text)}\"}"
        } + "]}"

    private fun escape(s: String) = s.replace("\\", "\\\\").replace("\"", "\\\"")
}
