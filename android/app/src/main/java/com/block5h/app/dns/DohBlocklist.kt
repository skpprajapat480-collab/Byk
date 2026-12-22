package com.block5h.app.dns

object DohBlocklist {

    private val domains: Set<String> = hashSetOf(
        "use-application-dns.net",
        "dns.google",
        "dns.google.com",
        "8888.google",
        "cloudflare-dns.com",
        "one.one.one.one",
        "mozilla.cloudflare-dns.com",
        "chrome.cloudflare-dns.com",
        "security.cloudflare-dns.com",
        "family.cloudflare-dns.com",
        "dns.quad9.net",
        "dns9.quad9.net",
        "dns10.quad9.net",
        "dns11.quad9.net",
        "dns.adguard.com",
        "dns.adguard-dns.com",
        "dns-family.adguard.com",
        "dns-unfiltered.adguard.com",
        "doh.opendns.com",
        "dns.opendns.com",
        "doh.familyshield.opendns.com",
        "dns.nextdns.io",
        "steering.nextdns.io",
        "doh.cleanbrowsing.org",
        "family-filter-dns.cleanbrowsing.org",
        "adult-filter-dns.cleanbrowsing.org",
        "security-filter-dns.cleanbrowsing.org",
        "dns.controld.com",
        "freedns.controld.com",
        "doh.mullvad.net",
        "dns.mullvad.net",
        "adblock.dns.mullvad.net",
        "base.dns.mullvad.net",
        "doh.pub",
        "dot.pub",
        "dns.alidns.com",
        "doh.dns.sb",
        "dns.dnswarden.com",
        "dns.switch.ch",
        "doh.applied-privacy.net",
        "doh.ffmuc.net",
        "dns.digitale-gesellschaft.ch",
        "doh.libredns.gr",
        "doh.tiarap.org",
        "sky.rethinkdns.com",
        "max.rethinkdns.com",
        "mask.icloud.com",
        "mask-h2.icloud.com"
    )

    fun isDohDomain(rawDomain: String): Boolean {
        val domain = BlocklistManager.normalizeDomain(rawDomain)
        if (domain.isEmpty()) return false
        var current = domain
        while (true) {
            if (domains.contains(current)) return true
            val dot = current.indexOf('.')
            if (dot == -1) break
            current = current.substring(dot + 1)
            if (!current.contains('.')) break
        }
        return false
    }
}
