export function parseAdminDevice(userAgent: string | null | undefined) {
  if (!userAgent) return '—';
  const browser = userAgent.includes('Edg/')
    ? 'Edge'
    : userAgent.includes('Chrome/')
      ? 'Chrome'
      : userAgent.includes('Firefox/')
        ? 'Firefox'
        : userAgent.includes('Safari/')
          ? 'Safari'
          : 'Browser';
  const os = /iPhone|iPad|iOS/.test(userAgent)
    ? 'iOS'
    : userAgent.includes('Android')
      ? 'Android'
      : /Mac OS X|Macintosh/.test(userAgent)
        ? 'macOS'
        : userAgent.includes('Windows')
          ? 'Windows'
          : userAgent.includes('Linux')
            ? 'Linux'
            : 'Unknown';
  return `${browser} / ${os}`;
}

export function maskAdminIp(ip: string | null | undefined) {
  if (!ip) return '—';
  if (ip === '::1' || ip === '127.0.0.1' || ip.endsWith('127.0.0.1')) {
    return 'local';
  }
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (ip.includes(':')) {
    const chunks = ip.split(':').filter(Boolean);
    return chunks.length >= 2 ? `${chunks[0]}:${chunks[1]}:*:*` : ip;
  }
  return ip;
}
