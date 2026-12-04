/**
 * Шифрование текста паролем прямо в браузере: PBKDF2-SHA-256 (600 000 итераций) + AES-256-GCM.
 * Формат результата: «PT1.» + base64url(salt[16] | iv[12] | ciphertext+tag).
 */

export const TEXT_CRYPTO_PREFIX = 'PT1.';
export const PBKDF2_ITERATIONS = 600_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

export class TextCryptoError extends Error {
  readonly code: 'format' | 'decrypt' | 'empty';

  constructor(code: 'format' | 'decrypt' | 'empty') {
    super(code);
    this.code = code;
  }
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveKey(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptText(
  plainText: string,
  password: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<string> {
  if (!plainText || !password) {
    throw new TextCryptoError('empty');
  }
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveKey(password, salt, iterations);
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      new TextEncoder().encode(plainText),
    ),
  );
  const packed = new Uint8Array(SALT_BYTES + IV_BYTES + cipher.length);
  packed.set(salt, 0);
  packed.set(iv, SALT_BYTES);
  packed.set(cipher, SALT_BYTES + IV_BYTES);
  return TEXT_CRYPTO_PREFIX + bytesToBase64Url(packed);
}

export async function decryptText(
  payload: string,
  password: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<string> {
  const trimmed = payload.trim();
  if (!trimmed || !password) {
    throw new TextCryptoError('empty');
  }
  if (!trimmed.startsWith(TEXT_CRYPTO_PREFIX)) {
    throw new TextCryptoError('format');
  }
  let packed: Uint8Array;
  try {
    packed = base64UrlToBytes(trimmed.slice(TEXT_CRYPTO_PREFIX.length));
  } catch {
    throw new TextCryptoError('format');
  }
  if (packed.length <= SALT_BYTES + IV_BYTES + 16) {
    throw new TextCryptoError('format');
  }
  const salt = packed.subarray(0, SALT_BYTES);
  const iv = packed.subarray(SALT_BYTES, SALT_BYTES + IV_BYTES);
  const cipher = packed.subarray(SALT_BYTES + IV_BYTES);
  try {
    const key = await deriveKey(password, salt, iterations);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipher as BufferSource,
    );
    return new TextDecoder().decode(plain);
  } catch {
    throw new TextCryptoError('decrypt');
  }
}
