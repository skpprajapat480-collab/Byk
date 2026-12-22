package com.block5h.app.dns

import java.net.InetAddress

data class SafeSearchTarget(
    val cname: String,
    val fallbackIpv4: ByteArray,
    val fallbackIpv6: ByteArray?
)

object SafeSearchRules {

    private val googleTarget = SafeSearchTarget(
        cname = "forcesafesearch.google.com",
        fallbackIpv4 = InetAddress.getByName("216.239.38.120").address,
        fallbackIpv6 = InetAddress.getByName("2001:4860:4802:32::78").address
    )

    private val bingTarget = SafeSearchTarget(
        cname = "strict.bing.com",
        fallbackIpv4 = InetAddress.getByName("204.79.197.220").address,
        fallbackIpv6 = null
    )

    private val youtubeTarget = SafeSearchTarget(
        cname = "restrict.youtube.com",
        fallbackIpv4 = InetAddress.getByName("216.239.38.120").address,
        fallbackIpv6 = InetAddress.getByName("2001:4860:4802:32::78").address
    )

    private val exactSafeSearchDomains: Map<String, SafeSearchTarget> = hashMapOf(
        "google.com" to googleTarget,
        "www.google.com" to googleTarget,
        "google.co.in" to googleTarget,
        "www.google.co.in" to googleTarget,
        "google.co.uk" to googleTarget,
        "www.google.co.uk" to googleTarget,
        "google.ca" to googleTarget,
        "www.google.ca" to googleTarget,
        "google.com.au" to googleTarget,
        "www.google.com.au" to googleTarget,
        "google.de" to googleTarget,
        "www.google.de" to googleTarget,
        "google.fr" to googleTarget,
        "www.google.fr" to googleTarget,
        "google.co.jp" to googleTarget,
        "www.google.co.jp" to googleTarget,
        "google.com.br" to googleTarget,
        "www.google.com.br" to googleTarget,
        "google.com.pk" to googleTarget,
        "www.google.com.pk" to googleTarget,
        "google.com.bd" to googleTarget,
        "www.google.com.bd" to googleTarget,
        "google.com.np" to googleTarget,
        "www.google.com.np" to googleTarget,
        "images.google.com" to googleTarget,
        "images.google.co.in" to googleTarget,
        "bing.com" to bingTarget,
        "www.bing.com" to bingTarget,
        "youtube.com" to youtubeTarget,
        "www.youtube.com" to youtubeTarget,
        "m.youtube.com" to youtubeTarget,
        "youtubei.googleapis.com" to youtubeTarget,
        "youtube.googleapis.com" to youtubeTarget,
        "www.youtube-nocookie.com" to youtubeTarget
    )

    private val bypassedTargets: Set<String> = hashSetOf(
        "forcesafesearch.google.com",
        "strict.bing.com",
        "restrict.youtube.com"
    )

    fun match(rawDomain: String): SafeSearchTarget? {
        val domain = BlocklistManager.normalizeDomain(rawDomain)
        if (domain.isEmpty() || bypassedTargets.contains(domain)) return null
        return exactSafeSearchDomains[domain]
    }
}
