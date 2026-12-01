package app.tabi.suica

import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class SuicaTest {
    private fun block(process: Int, y: Int, m: Int, d: Int, balance: Int, seq: Int, route: IntArray = intArrayOf(8, 0x1A, 9, 0x2B)): ByteArray {
        val packed = ((y - 2000) shl 9) or (m shl 5) or d
        val b = ByteArray(16)
        b[0] = 0x16; b[1] = process.toByte()
        b[4] = (packed shr 8).toByte(); b[5] = packed.toByte()
        route.forEachIndexed { i, v -> b[6 + i] = v.toByte() }
        b[10] = (balance and 0xFF).toByte(); b[11] = (balance shr 8).toByte()
        b[12] = (seq shr 16).toByte(); b[13] = (seq shr 8).toByte(); b[14] = seq.toByte()
        return b
    }

    @Test fun readCommandLayout() {
        val idm = ByteArray(8) { (it + 1).toByte() }
        val cmd = FeliCa.readCommand(idm, FeliCa.SERVICE_HISTORY, 0..1)
        assertEquals(cmd.size, cmd[0].toInt() and 0xFF)
        assertEquals(0x06, cmd[1].toInt())
        assertContentEquals(idm, cmd.copyOfRange(2, 10))
        assertEquals(1, cmd[10].toInt())
        assertEquals(0x0F, cmd[11].toInt()); assertEquals(0x09, cmd[12].toInt())
        assertEquals(2, cmd[13].toInt())
        assertContentEquals(byteArrayOf(0x80.toByte(), 0, 0x80.toByte(), 1), cmd.copyOfRange(14, 18))
        assertFailsWith<IllegalArgumentException> { FeliCa.readCommand(idm, FeliCa.SERVICE_HISTORY, 0..12) }
    }

    @Test fun responseParsing() {
        val data = block(1, 2026, 5, 20, 1000, 7)
        val resp = ByteArray(13) ; resp[1] = 0x07; resp[12] = 1
        assertContentEquals(data, FeliCa.parseReadResponse(resp + data)[0])
        val bad = resp.copyOf(); bad[10] = 0xA6.toByte()
        assertFailsWith<FeliCaException> { FeliCa.parseReadResponse(bad + data) }
        assertFailsWith<FeliCaException> { FeliCa.parseReadResponse(ByteArray(5)) }
    }

    @Test fun historyDerivesAmountsFromBalances() {
        val newest = block(0x02, 2026, 5, 21, 6580, 12)
        val mid = block(0x01, 2026, 5, 20, 3580, 11)
        val oldest = block(0x01, 2026, 5, 19, 3790, 10)
        val r = SuicaHistory.parse(listOf(newest, mid, oldest, ByteArray(16)))
        assertEquals(6580, r.balance)
        assertEquals(2, r.entries.size)
        assertEquals(SuicaEntry("2026-05-21", "topup", 3000, "Suica #12 ricarica"), r.entries[0])
        assertEquals("ride", r.entries[1].type); assertEquals(210, r.entries[1].amount)
        assertTrue(r.entries[1].text.contains("08-1A>09-2B"))
    }

    @Test fun purchasesAndEmpty() {
        val r = SuicaHistory.parse(listOf(block(0x46, 2026, 5, 20, 900, 5), block(0x01, 2026, 5, 20, 1000, 4)))
        assertEquals("purchase", r.entries[0].type); assertEquals(100, r.entries[0].amount)
        assertFailsWith<FeliCaException> { SuicaHistory.parse(listOf(ByteArray(16))) }
    }

    @Test fun busAndShopTopupLabels() {
        val r = SuicaHistory.parse(listOf(
            block(0x46, 2026, 5, 22, 3000, 3),   // balance went up through a shop counter: a top-up
            block(0x0D, 2026, 5, 21, 1000, 2),   // bus: no station codes
            block(0x01, 2026, 5, 20, 1230, 1),
        ))
        assertEquals("Suica #3 ricarica", r.entries[0].text); assertEquals("topup", r.entries[0].type)
        assertEquals("Suica #2 bus", r.entries[1].text); assertEquals(230, r.entries[1].amount)
    }

    @Test fun jsonMatchesTabiImportFormat() {
        val json = SuicaHistory.toJson(SuicaReading(500, listOf(SuicaEntry("2026-05-20", "ride", 210, "a \"b\"")), 0))
        assertEquals("{\"balance\":500,\"entries\":[{\"date\":\"2026-05-20\",\"type\":\"ride\",\"amount\":210,\"text\":\"a \\\"b\\\"\"}]}", json)
    }

    @Test fun jsonCarriesCardId() {
        val json = SuicaHistory.toJson(SuicaReading(207, emptyList(), 0), "01100A1073232508")
        assertEquals("{\"cardId\":\"01100A1073232508\",\"balance\":207,\"entries\":[]}", json)
    }
}
