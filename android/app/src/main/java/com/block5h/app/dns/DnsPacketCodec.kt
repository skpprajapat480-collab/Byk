package com.block5h.app.dns

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer

data class IpUdpPacket(
    val ipVersion: Int,
    val srcIp: ByteArray,
    val dstIp: ByteArray,
    val srcPort: Int,
    val dstPort: Int,
    val udpPayload: ByteArray
)

data class DnsQuestion(
    val txId: Int,
    val flags: Int,
    val qName: String,
    val qType: Int,
    val qClass: Int,
    val questionEndOffset: Int
)

object DnsPacketCodec {

    const val DNS_PORT = 53
    const val TYPE_A = 1
    const val TYPE_CNAME = 5
    const val TYPE_AAAA = 28
    const val TYPE_HTTPS = 65
    private const val CLASS_IN = 1
    private const val DEFAULT_TTL = 300

    fun parseIpUdpPacket(packet: ByteArray, length: Int): IpUdpPacket? {
        if (length < 28) return null
        val version = (packet[0].toInt() ushr 4) and 0x0F

        return when (version) {
            4 -> parseIpv4Udp(packet, length)
            6 -> parseIpv6Udp(packet, length)
            else -> null
        }
    }

    private fun parseIpv4Udp(packet: ByteArray, length: Int): IpUdpPacket? {
        val ihl = (packet[0].toInt() and 0x0F) * 4
        if (ihl < 20 || length < ihl + 8) return null
        val protocol = packet[9].toInt() and 0xFF
        if (protocol != 17) return null

        val srcIp = packet.copyOfRange(12, 16)
        val dstIp = packet.copyOfRange(16, 20)
        val srcPort = readUInt16(packet, ihl)
        val dstPort = readUInt16(packet, ihl + 2)
        val udpLen = readUInt16(packet, ihl + 4)
        if (udpLen < 8 || ihl + udpLen > length) return null

        val payload = packet.copyOfRange(ihl + 8, ihl + udpLen)
        return IpUdpPacket(4, srcIp, dstIp, srcPort, dstPort, payload)
    }

    private fun parseIpv6Udp(packet: ByteArray, length: Int): IpUdpPacket? {
        if (length < 48) return null
        val nextHeader = packet[6].toInt() and 0xFF
        if (nextHeader != 17) return null

        val srcIp = packet.copyOfRange(8, 24)
        val dstIp = packet.copyOfRange(24, 40)
        val srcPort = readUInt16(packet, 40)
        val dstPort = readUInt16(packet, 42)
        val udpLen = readUInt16(packet, 44)
        if (udpLen < 8 || 40 + udpLen > length) return null

        val payload = packet.copyOfRange(48, 40 + udpLen)
        return IpUdpPacket(6, srcIp, dstIp, srcPort, dstPort, payload)
    }

    fun parseDnsQuestion(dns: ByteArray): DnsQuestion? {
        if (dns.size < 17) return null
        val txId = readUInt16(dns, 0)
        val flags = readUInt16(dns, 2)
        val isResponse = (flags and 0x8000) != 0
        if (isResponse) return null

        val qdCount = readUInt16(dns, 4)
        if (qdCount < 1) return null

        val nameResult = readDomainName(dns, 12) ?: return null
        val afterName = nameResult.nextOffset
        if (afterName + 4 > dns.size) return null

        val qType = readUInt16(dns, afterName)
        val qClass = readUInt16(dns, afterName + 2)
        return DnsQuestion(
            txId = txId,
            flags = flags,
            qName = nameResult.name,
            qType = qType,
            qClass = qClass,
            questionEndOffset = afterName + 4
        )
    }

    private data class NameReadResult(val name: String, val nextOffset: Int)

    private fun readDomainName(dns: ByteArray, startOffset: Int): NameReadResult? {
        val sb = StringBuilder()
        var offset = startOffset
        var nextOffset = -1
        var jumped = false
        var jumps = 0

        while (offset < dns.size) {
            val len = dns[offset].toInt() and 0xFF
            if (len == 0) {
                if (!jumped) nextOffset = offset + 1
                break
            }
            if ((len and 0xC0) == 0xC0) {
                if (offset + 1 >= dns.size || jumps >= 10) return null
                val pointer = ((len and 0x3F) shl 8) or (dns[offset + 1].toInt() and 0xFF)
                if (pointer >= dns.size) return null
                if (!jumped) nextOffset = offset + 2
                offset = pointer
                jumped = true
                jumps++
                continue
            }
            if (len > 63 || offset + 1 + len > dns.size) return null
            if (sb.isNotEmpty()) sb.append('.')
            for (i in 0 until len) {
                val c = dns[offset + 1 + i].toInt() and 0xFF
                sb.append(c.toChar())
            }
            offset += 1 + len
            if (sb.length > 253) return null
        }

        if (nextOffset == -1) return null
        return NameReadResult(sb.toString().lowercase(), nextOffset)
    }

    fun buildNxDomainResponse(requestDns: ByteArray, q: DnsQuestion): ByteArray {
        val rd = q.flags and 0x0100
        val respFlags = 0x8080 or rd or 0x0003
        return buildHeaderAndQuestion(requestDns, q, respFlags, anCount = 0)
    }

    fun buildNoDataResponse(requestDns: ByteArray, q: DnsQuestion): ByteArray {
        val rd = q.flags and 0x0100
        val respFlags = 0x8080 or rd
        return buildHeaderAndQuestion(requestDns, q, respFlags, anCount = 0)
    }

    fun buildSafeSearchResponse(
        requestDns: ByteArray,
        q: DnsQuestion,
        cnameTarget: String,
        ipv4: ByteArray?,
        ipv6: ByteArray?
    ): ByteArray {
        if (q.qType == TYPE_HTTPS) {
            return buildNoDataResponse(requestDns, q)
        }
        if (q.qType == TYPE_AAAA && ipv6 == null) {
            return buildNoDataResponse(requestDns, q)
        }

        val includeA = q.qType == TYPE_A && ipv4 != null && ipv4.size == 4
        val includeAaaa = q.qType == TYPE_AAAA && ipv6 != null && ipv6.size == 16
        val includeCname = q.qType == TYPE_CNAME || includeA || includeAaaa

        if (!includeCname) {
            return buildNoDataResponse(requestDns, q)
        }

        val anCount = 1 + (if (includeA) 1 else 0) + (if (includeAaaa) 1 else 0)
        val rd = q.flags and 0x0100
        val respFlags = 0x8080 or rd

        val out = ByteArrayOutputStream(256)
        out.write(buildHeaderAndQuestion(requestDns, q, respFlags, anCount))

        val encodedQueryName = encodeDomainName(q.qName)
        val encodedTarget = encodeDomainName(cnameTarget)

        writeResourceRecord(out, encodedQueryName, TYPE_CNAME, DEFAULT_TTL, encodedTarget)

        if (includeA && ipv4 != null) {
            writeResourceRecord(out, encodedTarget, TYPE_A, DEFAULT_TTL, ipv4)
        }

        if (includeAaaa && ipv6 != null) {
            writeResourceRecord(out, encodedTarget, TYPE_AAAA, DEFAULT_TTL, ipv6)
        }

        return out.toByteArray()
    }

    fun buildSimpleQuery(domain: String, qType: Int): ByteArray {
        val out = ByteArrayOutputStream(64)
        val txId = ((System.nanoTime() xor domain.hashCode().toLong()) and 0xFFFF).toInt()
        writeUInt16(out, txId)
        writeUInt16(out, 0x0100)
        writeUInt16(out, 1)
        writeUInt16(out, 0)
        writeUInt16(out, 0)
        writeUInt16(out, 0)
        out.write(encodeDomainName(domain))
        writeUInt16(out, qType)
        writeUInt16(out, CLASS_IN)
        return out.toByteArray()
    }

    fun extractFirstAddressAnswer(response: ByteArray, expectedType: Int): ByteArray? {
        if (response.size < 12) return null
        val qdCount = readUInt16(response, 4)
        val anCount = readUInt16(response, 6)
        var offset = 12

        for (i in 0 until qdCount) {
            val res = readDomainName(response, offset) ?: return null
            offset = res.nextOffset + 4
            if (offset > response.size) return null
        }

        for (i in 0 until anCount) {
            val nameRes = readDomainName(response, offset) ?: return null
            offset = nameRes.nextOffset
            if (offset + 10 > response.size) return null
            val type = readUInt16(response, offset)
            val dataLen = readUInt16(response, offset + 8)
            offset += 10
            if (offset + dataLen > response.size) return null
            if (type == expectedType) {
                val expectedLen = if (expectedType == TYPE_A) 4 else 16
                if (dataLen == expectedLen) {
                    return response.copyOfRange(offset, offset + dataLen)
                }
            }
            offset += dataLen
        }
        return null
    }

    fun buildResponseIpUdpPacket(request: IpUdpPacket, dnsResponse: ByteArray): ByteArray {
        return if (request.ipVersion == 4) {
            buildIpv4UdpPacket(request.dstIp, request.srcIp, request.dstPort, request.srcPort, dnsResponse)
        } else {
            buildIpv6UdpPacket(request.dstIp, request.srcIp, request.dstPort, request.srcPort, dnsResponse)
        }
    }

    private fun buildIpv4UdpPacket(
        srcIp: ByteArray,
        dstIp: ByteArray,
        srcPort: Int,
        dstPort: Int,
        payload: ByteArray
    ): ByteArray {
        val ipHeaderLen = 20
        val udpLen = 8 + payload.size
        val totalLen = ipHeaderLen + udpLen
        val packet = ByteArray(totalLen)
        val buf = ByteBuffer.wrap(packet)

        buf.put(0x45.toByte())
        buf.put(0x00.toByte())
        buf.putShort(totalLen.toShort())
        buf.putShort(0.toShort())
        buf.putShort(0x4000.toShort())
        buf.put(64.toByte())
        buf.put(17.toByte())
        buf.putShort(0.toShort())
        buf.put(srcIp)
        buf.put(dstIp)

        val ipChecksum = internetChecksum(packet, 0, ipHeaderLen)
        packet[10] = ((ipChecksum ushr 8) and 0xFF).toByte()
        packet[11] = (ipChecksum and 0xFF).toByte()

        buf.putShort(srcPort.toShort())
        buf.putShort(dstPort.toShort())
        buf.putShort(udpLen.toShort())
        buf.putShort(0.toShort())
        buf.put(payload)

        return packet
    }

    private fun buildIpv6UdpPacket(
        srcIp: ByteArray,
        dstIp: ByteArray,
        srcPort: Int,
        dstPort: Int,
        payload: ByteArray
    ): ByteArray {
        val ipHeaderLen = 40
        val udpLen = 8 + payload.size
        val totalLen = ipHeaderLen + udpLen
        val packet = ByteArray(totalLen)
        val buf = ByteBuffer.wrap(packet)

        buf.putInt(0x60000000)
        buf.putShort(udpLen.toShort())
        buf.put(17.toByte())
        buf.put(64.toByte())
        buf.put(srcIp)
        buf.put(dstIp)

        buf.putShort(srcPort.toShort())
        buf.putShort(dstPort.toShort())
        buf.putShort(udpLen.toShort())
        buf.putShort(0.toShort())
        buf.put(payload)

        val checksum = ipv6UdpChecksum(srcIp, dstIp, packet, ipHeaderLen, udpLen)
        packet[ipHeaderLen + 6] = ((checksum ushr 8) and 0xFF).toByte()
        packet[ipHeaderLen + 7] = (checksum and 0xFF).toByte()

        return packet
    }

    private fun ipv6UdpChecksum(
        srcIp: ByteArray,
        dstIp: ByteArray,
        packet: ByteArray,
        udpOffset: Int,
        udpLen: Int
    ): Int {
        var sum = 0L
        sum += sumWords(srcIp, 0, 16)
        sum += sumWords(dstIp, 0, 16)
        sum += udpLen.toLong() and 0xFFFFFFFFL
        sum += 17L
        sum += sumWords(packet, udpOffset, udpLen)

        while ((sum ushr 16) != 0L) {
            sum = (sum and 0xFFFFL) + (sum ushr 16)
        }
        val inverted = sum.inv().toInt() and 0xFFFF
        return if (inverted == 0) 0xFFFF else inverted
    }

    private fun internetChecksum(data: ByteArray, offset: Int, length: Int): Int {
        var sum = sumWords(data, offset, length)
        while ((sum ushr 16) != 0L) {
            sum = (sum and 0xFFFFL) + (sum ushr 16)
        }
        return sum.inv().toInt() and 0xFFFF
    }

    private fun sumWords(data: ByteArray, offset: Int, length: Int): Long {
        var sum = 0L
        var i = 0
        while (i + 1 < length) {
            val high = data[offset + i].toInt() and 0xFF
            val low = data[offset + i + 1].toInt() and 0xFF
            sum += ((high shl 8) or low).toLong()
            i += 2
        }
        if (i < length) {
            val high = data[offset + i].toInt() and 0xFF
            sum += (high shl 8).toLong()
        }
        return sum
    }

    private fun buildHeaderAndQuestion(
        requestDns: ByteArray,
        q: DnsQuestion,
        respFlags: Int,
        anCount: Int
    ): ByteArray {
        val out = ByteArrayOutputStream(q.questionEndOffset)
        writeUInt16(out, q.txId)
        writeUInt16(out, respFlags)
        writeUInt16(out, 1)
        writeUInt16(out, anCount)
        writeUInt16(out, 0)
        writeUInt16(out, 0)
        out.write(requestDns, 12, q.questionEndOffset - 12)
        return out.toByteArray()
    }

    private fun writeResourceRecord(
        out: ByteArrayOutputStream,
        ownerName: ByteArray,
        type: Int,
        ttl: Int,
        rData: ByteArray
    ) {
        out.write(ownerName)
        writeUInt16(out, type)
        writeUInt16(out, CLASS_IN)
        writeInt32(out, ttl)
        writeUInt16(out, rData.size)
        out.write(rData)
    }

    private fun encodeDomainName(domain: String): ByteArray {
        val out = ByteArrayOutputStream(domain.length + 2)
        val clean = domain.trim().trimEnd('.')
        if (clean.isNotEmpty()) {
            for (label in clean.split('.')) {
                val bytes = label.toByteArray(Charsets.US_ASCII)
                val len = bytes.size.coerceAtMost(63)
                out.write(len)
                out.write(bytes, 0, len)
            }
        }
        out.write(0)
        return out.toByteArray()
    }

    private fun readUInt16(data: ByteArray, offset: Int): Int {
        return ((data[offset].toInt() and 0xFF) shl 8) or (data[offset + 1].toInt() and 0xFF)
    }

    private fun writeUInt16(out: ByteArrayOutputStream, value: Int) {
        out.write((value ushr 8) and 0xFF)
        out.write(value and 0xFF)
    }

    private fun writeInt32(out: ByteArrayOutputStream, value: Int) {
        out.write((value ushr 24) and 0xFF)
        out.write((value ushr 16) and 0xFF)
        out.write((value ushr 8) and 0xFF)
        out.write(value and 0xFF)
    }
}
