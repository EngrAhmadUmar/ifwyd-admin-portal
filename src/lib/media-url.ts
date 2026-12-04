/** Turn API file paths (uploaded images, documents) into browser-loadable URLs. */
export function resolveMediaUrl(url?: string | null): string | null {
  if (!url?.trim()) return null;
  const value = url.trim();

  if (value.startsWith("data:") || value.startsWith("blob:")) {
    return value;
  }

  // s3:// keys cannot load directly in the browser — backend should presign.
  if (value.startsWith("s3://")) return null;

  // Loopback absolute URLs break when the portal is opened via LAN IP
  // (Chrome Private Network Access). Prefer same-origin paths (Next proxy).
  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(value)) {
    try {
      const parsed = new URL(value);
      return `${parsed.pathname}${parsed.search}`;
    } catch {
      return value;
    }
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return value.startsWith("/") ? value : `/${value}`;
}
