export function getBasePath(): string {
  const raw =
    typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ===
      'string'
      ? (import.meta as { env?: { BASE_URL?: string } }).env!.BASE_URL!
      : '/';

  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function resolveAssetUrl(src: string, baseOverride?: string): string {
  const cleaned = (src ?? '').trim();
  if (!cleaned) return '';
  if (/^(https?:|data:|blob:)/i.test(cleaned)) return cleaned;

  const base = baseOverride ?? getBasePath();
  if (base !== '/' && cleaned.startsWith(base)) return cleaned;
  return `${base}${cleaned.replace(/^\/+/, '')}`;
}
