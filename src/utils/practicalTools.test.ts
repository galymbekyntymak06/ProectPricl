import { describe, expect, it } from 'vitest';
import { buildDeletionRequest } from '@/utils/deletionRequest';
import { hasSensitiveMetadata, readJpegMetadata, stripJpegMetadata } from '@/utils/exif';
import { analyzeMessage, extractUrls } from '@/utils/messageAnalyzer';
import { analyzeLink, getRegistrableDomain, levenshtein } from '@/utils/phishingLink';
import { findSuffixCount, sha1Hex } from '@/utils/pwnedPasswords';
import {
  PASSPHRASE_WORDS,
  generatePassphrase,
  generatePassword,
  secureRandomInt,
} from '@/utils/secureRandom';
import { decryptText, encryptText, TextCryptoError } from '@/utils/textCrypto';

/** Собирает минимальный JPEG с EXIF: производитель, модель и GPS-координаты */
function buildJpegWithExif(): Uint8Array {
  const tiff = new Uint8Array(168);
  const view = new DataView(tiff.buffer);
  const le = true;
  tiff[0] = 0x49;
  tiff[1] = 0x49;
  view.setUint16(2, 42, le);
  view.setUint32(4, 8, le);
  // IFD0: 3 записи
  view.setUint16(8, 3, le);
  const entry = (
    offset: number,
    tag: number,
    type: number,
    count: number,
    value: number,
  ) => {
    view.setUint16(offset, tag, le);
    view.setUint16(offset + 2, type, le);
    view.setUint32(offset + 4, count, le);
    view.setUint32(offset + 8, value, le);
  };
  entry(10, 0x010f, 2, 6, 50); // Make
  entry(22, 0x0110, 2, 10, 56); // Model
  entry(34, 0x8825, 4, 1, 66); // GPS IFD
  view.setUint32(46, 0, le);
  tiff.set(new TextEncoder().encode('Apple\0'), 50);
  tiff.set(new TextEncoder().encode('iPhone 15\0'), 56);
  // GPS IFD: 4 записи
  view.setUint16(66, 4, le);
  entry(68, 0x0001, 2, 2, 0);
  tiff[76] = 'N'.charCodeAt(0);
  entry(80, 0x0002, 5, 3, 120);
  entry(92, 0x0003, 2, 2, 0);
  tiff[100] = 'E'.charCodeAt(0);
  entry(104, 0x0004, 5, 3, 144);
  view.setUint32(116, 0, le);
  const rational = (offset: number, num: number, den: number) => {
    view.setUint32(offset, num, le);
    view.setUint32(offset + 4, den, le);
  };
  rational(120, 43, 1);
  rational(128, 14, 1);
  rational(136, 3830, 100);
  rational(144, 76, 1);
  rational(152, 56, 1);
  rational(160, 1200, 100);

  const exifHeader = new TextEncoder().encode('Exif\0\0');
  const app1Length = 2 + exifHeader.length + tiff.length;
  const app0 = [
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 1, 1, 0, 0, 1, 0, 1, 0, 0,
  ];
  const parts = [
    [0xff, 0xd8],
    app0,
    [0xff, 0xe1, app1Length >> 8, app1Length & 0xff],
    Array.from(exifHeader),
    Array.from(tiff),
    [0xff, 0xfe, 0x00, 0x07, 0x68, 0x65, 0x6c, 0x6c, 0x6f], // COM "hello"
    [0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9],
  ];
  return new Uint8Array(parts.flat());
}

/** Детерминированный источник «случайности» для тестов */
function sequenceRandom(values: number[]) {
  let index = 0;
  return (buffer: Uint32Array<ArrayBuffer>) => {
    buffer[0] = values[index % values.length];
    index += 1;
    return buffer;
  };
}

describe('exif.ts', () => {
  it('находит производителя, модель и GPS-координаты в JPEG', () => {
    const summary = readJpegMetadata(buildJpegWithExif());
    expect(summary.hasExif).toBe(true);
    expect(summary.make).toBe('Apple');
    expect(summary.model).toBe('iPhone 15');
    expect(summary.gps?.latitude).toBeCloseTo(43.243972, 5);
    expect(summary.gps?.longitude).toBeCloseTo(76.936667, 5);
    expect(hasSensitiveMetadata(summary)).toBe(true);
  });

  it('удаляет EXIF и комментарии без перекодирования изображения', () => {
    const original = buildJpegWithExif();
    const stripped = stripJpegMetadata(original);
    expect(stripped).not.toBeNull();
    const after = readJpegMetadata(stripped as Uint8Array);
    expect(after.hasExif).toBe(false);
    expect(after.gps).toBeUndefined();
    expect(after.metadataBytes).toBe(0);
    // APP0 (JFIF) и сжатые данные после SOS сохраняются
    const tail = Array.from((stripped as Uint8Array).slice(-9));
    expect(tail).toEqual([0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9]);
    expect((stripped as Uint8Array)[3]).toBe(0xe0);
  });

  it('не ломается на файлах, которые не являются JPEG', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
    expect(readJpegMetadata(png).hasExif).toBe(false);
    expect(stripJpegMetadata(png)).toBeNull();
  });
});

describe('phishingLink.ts', () => {
  it('выделяет регистрируемый домен', () => {
    expect(getRegistrableDomain('www.kaspi.kz')).toBe('kaspi.kz');
    expect(getRegistrableDomain('qamqor.gov.kz')).toBe('gov.kz');
    expect(getRegistrableDomain('shop.example.com.kz')).toBe('example.com.kz');
    expect(levenshtein('kaspl', 'kaspi')).toBe(1);
  });

  it('считает официальный домен с HTTPS низким риском', () => {
    const result = analyzeLink('https://kaspi.kz/shop');
    expect(result.level).toBe('low');
    expect(result.findings.some((f) => f.id === 'officialDomain')).toBe(true);
  });

  it('ловит подделку бренда и подозрительную зону', () => {
    const result = analyzeLink('http://kaspi-bonus.top/login');
    expect(result.level).toBe('danger');
    const ids = result.findings.map((f) => f.id);
    expect(ids).toContain('brandImpersonation');
    expect(ids).toContain('suspiciousTld');
    expect(ids).toContain('noHttps');
  });

  it('ловит похожий домен, приём с @ и IP-адрес', () => {
    expect(analyzeLink('kaspl.kz').findings.map((f) => f.id)).toContain('lookalike');
    expect(
      analyzeLink('https://kaspi.kz@evil.example/pay').findings.map((f) => f.id),
    ).toContain('atSign');
    expect(analyzeLink('http://185.22.11.4/egov').level).toBe('danger');
  });

  it('ловит смешение кириллицы и латиницы в домене', () => {
    const result = analyzeLink('https://kаspi.kz'); // «а» — кириллица
    expect(result.level).toBe('danger');
    expect(result.findings.map((f) => f.id)).toContain('mixedScripts');
  });

  it('не путает короткие бренды с частью другого слова', () => {
    expect(analyzeLink('https://abcc.com').findings.map((f) => f.id)).not.toContain(
      'brandImpersonation',
    );
    expect(analyzeLink('https://bcc-bonus.site').findings.map((f) => f.id)).toContain(
      'brandImpersonation',
    );
    expect(analyzeLink('https://kaspibonus.click').level).toBe('danger');
  });

  it('отклоняет пустой ввод и опасные схемы', () => {
    expect(analyzeLink('   ').level).toBe('invalid');
    expect(analyzeLink('javascript:alert(1)').level).toBe('danger');
  });
});

describe('messageAnalyzer.ts', () => {
  it('распознаёт классический звонок «службы безопасности»', () => {
    const result = analyzeMessage(
      'Здравствуйте, это служба безопасности банка. На вас оформляют кредит. Срочно продиктуйте код из СМС, чтобы отменить заявку.',
    );
    const ids = result.flags.map((f) => f.id);
    expect(ids).toEqual(
      expect.arrayContaining(['smsCode', 'authority', 'urgency', 'loanOnYourName']),
    );
    expect(result.level).toBe('danger');
  });

  it('распознаёт «родственника в беде» и просьбу перевести деньги', () => {
    const result = analyzeMessage(
      'Мама, я попал в беду, это мой новый номер. Скинь 50 000 на карту, никому не говори',
    );
    const ids = result.flags.map((f) => f.id);
    expect(ids).toEqual(
      expect.arrayContaining(['relativeInTrouble', 'moneyTransfer', 'secrecy']),
    );
    expect(result.level).toBe('danger');
  });

  it('проверяет ссылки внутри сообщения', () => {
    const text =
      'Ваша посылка не доставлена. Оплатите доставку: http://kazpost-delivery.xyz/pay';
    expect(extractUrls(text)).toEqual(['http://kazpost-delivery.xyz/pay']);
    const result = analyzeMessage(text);
    expect(result.flags.map((f) => f.id)).toEqual(
      expect.arrayContaining(['delivery', 'riskyLink']),
    );
    expect(result.level).toBe('danger');
  });

  it('распознаёт предложение стать дроппером', () => {
    const result = analyzeMessage(
      'Лёгкий заработок! Нужно просто принимать переводы на свою карту за процент',
    );
    expect(result.flags.map((f) => f.id)).toContain('dropperJob');
  });

  it('спокойное бытовое сообщение остаётся с низким риском', () => {
    const result = analyzeMessage('Привет! Встречаемся завтра в 7 у кинотеатра?');
    expect(result.level).toBe('low');
    expect(analyzeMessage('').level).toBe('empty');
  });
});

describe('secureRandom.ts', () => {
  it('не допускает смещения: значения за пределом отбрасываются', () => {
    // Для max=3 предел = floor(2^32/3)*3 = 4294967295, значение 4294967295 отбрасывается
    const random = sequenceRandom([4294967295, 7]);
    expect(secureRandomInt(3, random)).toBe(1);
  });

  it('генерирует пароль нужной длины со всеми выбранными группами символов', () => {
    for (let i = 0; i < 20; i += 1) {
      const { value, entropyBits } = generatePassword({
        length: 20,
        lowercase: true,
        uppercase: true,
        digits: true,
        symbols: true,
        excludeAmbiguous: true,
      });
      expect(value).toHaveLength(20);
      expect(/[a-z]/.test(value)).toBe(true);
      expect(/[A-Z]/.test(value)).toBe(true);
      expect(/[0-9]/.test(value)).toBe(true);
      expect(/[^a-zA-Z0-9]/.test(value)).toBe(true);
      expect(/[0O1lI|]/.test(value)).toBe(false);
      expect(entropyBits).toBeGreaterThan(110);
    }
  });

  it('генерирует парольную фразу из словаря', () => {
    const { value, entropyBits } = generatePassphrase({
      words: 6,
      separator: '-',
      capitalize: false,
      addNumber: false,
    });
    const parts = value.split('-');
    expect(parts).toHaveLength(6);
    for (const part of parts) {
      expect(PASSPHRASE_WORDS).toContain(part);
    }
    expect(entropyBits).toBeGreaterThanOrEqual(50);
    expect(new Set(PASSPHRASE_WORDS).size).toBe(PASSPHRASE_WORDS.length);
  });
});

describe('textCrypto.ts', () => {
  it('шифрует и расшифровывает текст, а неверный пароль отклоняет', async () => {
    const secret = 'Резервные коды: 1234-5678';
    const payload = await encryptText(secret, 'correct horse', 1000);
    expect(payload.startsWith('PT1.')).toBe(true);
    expect(payload).not.toContain('1234');
    await expect(decryptText(payload, 'correct horse', 1000)).resolves.toBe(secret);
    await expect(decryptText(payload, 'wrong', 1000)).rejects.toBeInstanceOf(
      TextCryptoError,
    );
    await expect(decryptText('garbage', 'x', 1000)).rejects.toMatchObject({
      code: 'format',
    });
  });
});

describe('pwnedPasswords.ts', () => {
  it('считает SHA-1 и находит суффикс в ответе API', async () => {
    const hash = await sha1Hex('password');
    expect(hash).toBe('5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
    const body =
      '003D68EB55068C33ACE09247EE4C639306B:3\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:10434004\r\n';
    expect(findSuffixCount(body, hash.slice(5))).toBe(10434004);
    expect(findSuffixCount(body, 'FFFFF')).toBe(0);
  });
});

describe('deletionRequest.ts', () => {
  const base = {
    fullName: 'Иванов Иван',
    contact: 'ivan@example.com',
    organization: 'ТОО «Пример»',
    accountInfo: '+7 700 000 00 00',
    details: '',
    date: '04.12.2026',
  };

  it('ссылается на Закон РК № 94-V для Казахстана', () => {
    const letter = buildDeletionRequest({
      ...base,
      jurisdiction: 'kz',
      requestType: 'delete',
    });
    expect(letter.body).toContain('№ 94-V');
    expect(letter.body).toContain('статьи 24');
    expect(letter.body).toContain('ТОО «Пример»');
  });

  it('ссылается на 152-ФЗ и срок 10 рабочих дней для России', () => {
    const letter = buildDeletionRequest({
      ...base,
      jurisdiction: 'ru',
      requestType: 'access',
    });
    expect(letter.body).toContain('152-ФЗ');
    expect(letter.body).toContain('десяти рабочих дней');
  });

  it('формирует письмо на английском для GDPR', () => {
    const letter = buildDeletionRequest({
      ...base,
      jurisdiction: 'eu',
      requestType: 'withdraw',
    });
    expect(letter.subject).toContain('Article 7(3)');
    expect(letter.body).toContain('one month');
  });
});
