const LIMITATIONS = [
  {
    area: 'System VPN settings',
    detail:
      'Any user can disconnect or delete the VPN from Android Settings. Enabling Always-on VPN and Block connections without VPN cuts internet if disconnected, though it can still be toggled off manually.',
  },
  {
    area: 'Force stop or uninstall',
    detail:
      'Without Device Owner MDM provisioning, Android allows Force Stop and uninstall. The optional Device Admin receiver forces an extra deactivation step with a warning message during an active lock.',
  },
  {
    area: 'Private DNS (DNS-over-TLS)',
    detail:
      'Custom Private DNS bypasses local VPN DNS filtering. Block5H detects it and opens Settings, but normal apps cannot switch it off automatically.',
  },
  {
    area: 'Hardcoded IPs and built-in proxy browsers',
    detail:
      'Traffic connecting directly to raw IP addresses or tunneling through built-in browser VPNs (Opera VPN, Tor, WARP) bypasses DNS-only blocking.',
  },
  {
    area: 'Safe Mode, ADB, and factory reset',
    detail:
      'Android Safe Mode disables third-party apps, ADB can run uninstall commands from a computer, and a factory reset wipes the device and lock state.',
  },
  {
    area: 'Reboot with clock manipulation',
    detail:
      'Within the same boot session, SystemClock.elapsedRealtime() cannot be altered. Across a reboot it resets to zero, so Block5H guards against rewinds with persisted heartbeats.',
  },
  {
    area: 'OEM battery managers',
    detail:
      'Xiaomi, Oppo, Realme, Vivo, and Huawei devices may kill background VPN services unless Autostart and Unrestricted battery are enabled manually.',
  },
  {
    area: 'Shared platforms and CDNs',
    detail:
      'Adult content hosted inside general-purpose platforms (social networks or messaging apps) cannot be separated by domain blocking alone.',
  },
];

export function LimitationsView() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E2A3A] dark:bg-[#10161F] overflow-hidden transition-colors">
        <div className="border-b border-[#E2E8F0] dark:border-[#1E2A3A] px-6 py-5">
          <h2 className="text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Honest Android limitations
          </h2>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Block5H uses no root, no Accessibility Service, and no remote MDM control. These OS-level escape hatches remain possible on standard Android phones.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-medium text-[#475569] dark:border-[#1E2A3A] dark:text-[#94A3B8]">
                <th className="px-6 py-3.5 whitespace-nowrap">Vector</th>
                <th className="px-6 py-3.5">Why it happens and mitigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm dark:divide-[#1E2A3A]">
              {LIMITATIONS.map((row) => (
                <tr key={row.area} className="hover:bg-[#F8FAFC] dark:hover:bg-[#131B26]">
                  <td className="px-6 py-4 align-top font-medium text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
                    {row.area}
                  </td>
                  <td className="px-6 py-4 align-top leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    {row.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#1E2A3A] dark:bg-[#10161F] transition-colors">
        <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Privacy guarantees</h3>
        <div className="mt-3 grid grid-cols-1 gap-4 text-sm text-[#475569] dark:text-[#94A3B8] sm:grid-cols-2">
          <p>Zero browsing history logs — blocked and allowed DNS queries are handled only in memory and discarded immediately.</p>
          <p>No accounts, telemetry, crash reporting SDKs, or external analytics endpoints anywhere in the project.</p>
        </div>
      </section>
    </div>
  );
}
