/**
 * Проверка пароля по базе утечек Have I Been Pwned методом k-анонимности:
 * в сеть уходят только первые 5 символов SHA-1-хеша, сам пароль и полный хеш остаются в браузере.
 * https://haveibeenpwned.com/API/v3#PwnedPasswords
 */

export const PWNED_RANGE_ENDPOINT = 'https://api.pwnedpasswords.com/range/';

export async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/** Ищет суффикс хеша в ответе API и возвращает число утечек (0 — не найден) */
export function findSuffixCount(responseText: string, suffix: string): number {
  const target = suffix.toUpperCase();
  for (const line of responseText.split(/\r?\n/)) {
    const [hashSuffix, countText] = line.trim().split(':');
    if (hashSuffix && hashSuffix.toUpperCase() === target) {
      const count = Number.parseInt(countText ?? '0', 10);
      return Number.isFinite(count) ? count : 0;
    }
  }
  return 0;
}

export interface PwnedCheckResult {
  count: number;
  hashPrefix: string;
}

export async function checkPasswordPwned(
  password: string,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<PwnedCheckResult> {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const response = await fetchImpl(`${PWNED_RANGE_ENDPOINT}${prefix}`, {
    method: 'GET',
    // Padding скрывает от наблюдателя размер ответа (и значит — какой префикс запрошен)
    headers: { 'Add-Padding': 'true' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const body = await response.text();
  return { count: findSuffixCount(body, suffix), hashPrefix: prefix };
}
