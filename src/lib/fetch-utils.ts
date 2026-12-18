export async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 7000,
  init?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'User-Agent': 'MacroCryptoSignalDesk/1.0 (+https://github.com/Ayush-web28/Macro-Crypto-Signal-Desk)',
        Accept: 'application/json, text/plain, */*',
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchTextWithTimeout(
  url: string,
  timeoutMs = 7000,
  init?: RequestInit
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'User-Agent': 'MacroCryptoSignalDesk/1.0 (+https://github.com/Ayush-web28/Macro-Crypto-Signal-Desk)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
    }

    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

export function isTimestampStale(isoString: string | null | undefined, maxAgeMs: number): boolean {
  if (!isoString) return true;
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) return true;
  return Date.now() - parsed > maxAgeMs;
}
