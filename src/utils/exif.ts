/**
 * Минимальный разбор и удаление метаданных JPEG без сторонних библиотек.
 * Работает полностью в памяти браузера: файл никуда не отправляется.
 */

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
}

export interface ExifSummary {
  /** Найден ли блок EXIF (APP1) */
  hasExif: boolean;
  /** Найден ли блок XMP (тоже может содержать координаты и сведения об устройстве) */
  hasXmp: boolean;
  make?: string;
  model?: string;
  software?: string;
  dateTime?: string;
  dateTimeOriginal?: string;
  orientation?: number;
  gps?: GpsCoordinates;
  /** Сколько байт занимают сегменты метаданных */
  metadataBytes: number;
}

const TAG_MAKE = 0x010f;
const TAG_MODEL = 0x0110;
const TAG_ORIENTATION = 0x0112;
const TAG_SOFTWARE = 0x0131;
const TAG_DATETIME = 0x0132;
const TAG_EXIF_IFD = 0x8769;
const TAG_GPS_IFD = 0x8825;
const TAG_DATETIME_ORIGINAL = 0x9003;

const GPS_LAT_REF = 0x0001;
const GPS_LAT = 0x0002;
const GPS_LON_REF = 0x0003;
const GPS_LON = 0x0004;

const TYPE_SIZES: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  7: 1, // UNDEFINED
  9: 4, // SLONG
  10: 8, // SRATIONAL
};

export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

interface JpegSegment {
  marker: number;
  /** Смещение маркера (0xFF xx) */
  start: number;
  /** Смещение после конца сегмента */
  end: number;
  /** Смещение начала полезных данных (после длины) */
  dataStart: number;
}

/**
 * Перебирает сегменты JPEG до начала сжатых данных (SOS).
 */
function readJpegSegments(bytes: Uint8Array): {
  segments: JpegSegment[];
  sosOffset: number;
} {
  const segments: JpegSegment[] = [];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      break;
    }
    const marker = bytes[offset + 1];
    // Заполняющие байты 0xFF допускаются стандартом
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xda) {
      return { segments, sosOffset: offset };
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (length < 2) {
      break;
    }
    const end = offset + 2 + length;
    if (end > bytes.length) {
      break;
    }
    segments.push({ marker, start: offset, end, dataStart: offset + 4 });
    offset = end;
  }
  return { segments, sosOffset: -1 };
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  for (let i = 0; i < length && start + i < bytes.length; i += 1) {
    const code = bytes[start + i];
    if (code === 0) {
      break;
    }
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function startsWithAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    if (bytes[offset + i] !== text.charCodeAt(i)) {
      return false;
    }
  }
  return true;
}

interface IfdEntry {
  tag: number;
  type: number;
  count: number;
  /** Абсолютное смещение значения внутри исходного массива */
  valueOffset: number;
}

class TiffReader {
  private readonly bytes: Uint8Array;
  private readonly tiffStart: number;
  private readonly view: DataView;
  private readonly littleEndian: boolean;

  constructor(bytes: Uint8Array, tiffStart: number) {
    this.bytes = bytes;
    this.tiffStart = tiffStart;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.littleEndian = bytes[tiffStart] === 0x49; // 'II'
  }

  u16(offset: number): number {
    return this.view.getUint16(offset, this.littleEndian);
  }

  u32(offset: number): number {
    return this.view.getUint32(offset, this.littleEndian);
  }

  firstIfdOffset(): number {
    return this.tiffStart + this.u32(this.tiffStart + 4);
  }

  readIfd(absOffset: number): IfdEntry[] {
    const entries: IfdEntry[] = [];
    if (absOffset + 2 > this.bytes.length) {
      return entries;
    }
    const count = this.u16(absOffset);
    for (let i = 0; i < count; i += 1) {
      const entryOffset = absOffset + 2 + i * 12;
      if (entryOffset + 12 > this.bytes.length) {
        break;
      }
      const tag = this.u16(entryOffset);
      const type = this.u16(entryOffset + 2);
      const itemCount = this.u32(entryOffset + 4);
      const size = (TYPE_SIZES[type] ?? 1) * itemCount;
      const valueOffset =
        size <= 4 ? entryOffset + 8 : this.tiffStart + this.u32(entryOffset + 8);
      entries.push({ tag, type, count: itemCount, valueOffset });
    }
    return entries;
  }

  ascii(entry: IfdEntry): string {
    return readAscii(this.bytes, entry.valueOffset, entry.count);
  }

  short(entry: IfdEntry): number {
    return this.u16(entry.valueOffset);
  }

  long(entry: IfdEntry): number {
    return entry.type === 3 ? this.u16(entry.valueOffset) : this.u32(entry.valueOffset);
  }

  rationals(entry: IfdEntry): number[] {
    const out: number[] = [];
    for (let i = 0; i < entry.count; i += 1) {
      const offset = entry.valueOffset + i * 8;
      if (offset + 8 > this.bytes.length) {
        break;
      }
      const num = this.u32(offset);
      const den = this.u32(offset + 4);
      out.push(den === 0 ? 0 : num / den);
    }
    return out;
  }
}

function dmsToDecimal(dms: number[], ref: string): number | null {
  if (dms.length < 3 || dms.some((v) => !Number.isFinite(v))) {
    return null;
  }
  const value = dms[0] + dms[1] / 60 + dms[2] / 3600;
  const signed = ref === 'S' || ref === 'W' ? -value : value;
  return Math.round(signed * 1e6) / 1e6;
}

function parseTiff(bytes: Uint8Array, tiffStart: number, summary: ExifSummary): void {
  const byteOrderOk =
    (bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49) ||
    (bytes[tiffStart] === 0x4d && bytes[tiffStart + 1] === 0x4d);
  if (!byteOrderOk) {
    return;
  }
  const reader = new TiffReader(bytes, tiffStart);
  const ifd0 = reader.readIfd(reader.firstIfdOffset());

  let exifIfdOffset: number | null = null;
  let gpsIfdOffset: number | null = null;

  for (const entry of ifd0) {
    switch (entry.tag) {
      case TAG_MAKE:
        summary.make = reader.ascii(entry) || undefined;
        break;
      case TAG_MODEL:
        summary.model = reader.ascii(entry) || undefined;
        break;
      case TAG_SOFTWARE:
        summary.software = reader.ascii(entry) || undefined;
        break;
      case TAG_DATETIME:
        summary.dateTime = reader.ascii(entry) || undefined;
        break;
      case TAG_ORIENTATION:
        summary.orientation = reader.short(entry);
        break;
      case TAG_EXIF_IFD:
        exifIfdOffset = tiffStart + reader.long(entry);
        break;
      case TAG_GPS_IFD:
        gpsIfdOffset = tiffStart + reader.long(entry);
        break;
      default:
        break;
    }
  }

  if (exifIfdOffset !== null && exifIfdOffset < bytes.length) {
    for (const entry of reader.readIfd(exifIfdOffset)) {
      if (entry.tag === TAG_DATETIME_ORIGINAL) {
        summary.dateTimeOriginal = reader.ascii(entry) || undefined;
      }
    }
  }

  if (gpsIfdOffset !== null && gpsIfdOffset < bytes.length) {
    let latRef = 'N';
    let lonRef = 'E';
    let lat: number[] = [];
    let lon: number[] = [];
    for (const entry of reader.readIfd(gpsIfdOffset)) {
      if (entry.tag === GPS_LAT_REF) latRef = reader.ascii(entry) || 'N';
      if (entry.tag === GPS_LON_REF) lonRef = reader.ascii(entry) || 'E';
      if (entry.tag === GPS_LAT) lat = reader.rationals(entry);
      if (entry.tag === GPS_LON) lon = reader.rationals(entry);
    }
    const latitude = dmsToDecimal(lat, latRef);
    const longitude = dmsToDecimal(lon, lonRef);
    if (latitude !== null && longitude !== null && !(latitude === 0 && longitude === 0)) {
      summary.gps = { latitude, longitude };
    }
  }
}

/** Маркеры сегментов, которые содержат метаданные и безопасно удаляются */
function isMetadataMarker(marker: number): boolean {
  // APP1 (EXIF/XMP), APP3–APP15 (в т.ч. APP13 IPTC/Photoshop), COM (комментарий).
  // APP0 (JFIF) и APP2 (ICC-профиль цвета) сохраняем, чтобы не испортить цвета.
  return marker === 0xe1 || (marker >= 0xe3 && marker <= 0xef) || marker === 0xfe;
}

/**
 * Читает EXIF/XMP из JPEG. Для других форматов возвращает пустую сводку.
 */
export function readJpegMetadata(bytes: Uint8Array): ExifSummary {
  const summary: ExifSummary = { hasExif: false, hasXmp: false, metadataBytes: 0 };
  if (!isJpeg(bytes)) {
    return summary;
  }
  const { segments } = readJpegSegments(bytes);
  for (const segment of segments) {
    if (isMetadataMarker(segment.marker)) {
      summary.metadataBytes += segment.end - segment.start;
    }
    if (segment.marker !== 0xe1) {
      continue;
    }
    if (startsWithAscii(bytes, segment.dataStart, 'Exif\0\0')) {
      summary.hasExif = true;
      try {
        parseTiff(bytes, segment.dataStart + 6, summary);
      } catch {
        // Повреждённый EXIF не должен ломать интерфейс — считаем, что он есть, но не читается
      }
    } else if (
      startsWithAscii(bytes, segment.dataStart, 'http://ns.adobe.com/xap/1.0/')
    ) {
      summary.hasXmp = true;
    }
  }
  return summary;
}

/**
 * Удаляет из JPEG сегменты метаданных без перекодирования изображения (качество не меняется).
 * Возвращает null, если файл не JPEG или структура не распознана.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array | null {
  if (!isJpeg(bytes)) {
    return null;
  }
  const { segments, sosOffset } = readJpegSegments(bytes);
  if (sosOffset < 0) {
    return null;
  }
  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  for (const segment of segments) {
    if (!isMetadataMarker(segment.marker)) {
      kept.push(bytes.subarray(segment.start, segment.end));
    }
  }
  kept.push(bytes.subarray(sosOffset));
  const total = kept.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of kept) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function hasSensitiveMetadata(summary: ExifSummary): boolean {
  return Boolean(
    summary.gps ||
    summary.make ||
    summary.model ||
    summary.dateTimeOriginal ||
    summary.dateTime ||
    summary.hasXmp,
  );
}
