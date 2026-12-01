package app.tabi.suica

/** FeliCa "Read Without Encryption" framing. Pure Kotlin so it can be unit-tested on the JVM. */
object FeliCa {
    /** Suica / IC card history service (little-endian on the wire: 0F 09). */
    const val SERVICE_HISTORY = 0x090F
    const val BLOCK_SIZE = 16

    fun readCommand(idm: ByteArray, serviceCode: Int, blocks: IntRange): ByteArray {
        require(idm.size == 8) { "IDm must be 8 bytes" }
        require(blocks.first >= 0 && blocks.last <= 255 && blocks.count() in 1..12) { "1..12 blocks per request" }
        val body = ArrayList<Byte>()
        body.add(0x06)
        idm.forEach { body.add(it) }
        body.add(1) // number of services
        body.add((serviceCode and 0xFF).toByte())
        body.add((serviceCode shr 8 and 0xFF).toByte())
        body.add(blocks.count().toByte())
        for (b in blocks) {
            body.add(0x80.toByte()) // 2-byte block list element, access mode 0
            body.add(b.toByte())
        }
        return byteArrayOf((body.size + 1).toByte()) + body.toByteArray()
    }

    /** Returns the 16-byte blocks of a Read Without Encryption response, or throws with a readable reason. */
    fun parseReadResponse(response: ByteArray): List<ByteArray> {
        if (response.size < 13 || (response[1].toInt() and 0xFF) != 0x07) throw FeliCaException("Risposta FeliCa inattesa")
        val status1 = response[10].toInt() and 0xFF
        val status2 = response[11].toInt() and 0xFF
        if (status1 != 0) throw FeliCaException("Lettura rifiutata (stato %02X %02X): non sembra una Suica/IC leggibile".format(status1, status2))
        val count = response[12].toInt() and 0xFF
        if (response.size < 13 + count * BLOCK_SIZE) throw FeliCaException("Risposta FeliCa incompleta")
        return List(count) { i -> response.copyOfRange(13 + i * BLOCK_SIZE, 13 + (i + 1) * BLOCK_SIZE) }
    }
}

class FeliCaException(message: String) : Exception(message)
