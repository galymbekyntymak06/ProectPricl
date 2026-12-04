import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { Download, ImageOff, MapPin, Upload } from 'lucide-react';
import { CyberButton, HudPanel } from '@/components/ui';
import { VerdictBanner, cardClass, labelClass } from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import {
  hasSensitiveMetadata,
  isJpeg,
  readJpegMetadata,
  stripJpegMetadata,
  type ExifSummary,
} from '@/utils/exif';

interface ProcessedImage {
  fileName: string;
  originalSize: number;
  summary: ExifSummary;
  cleanBlob: Blob;
  cleanUrl: string;
  method: 'lossless' | 'reencode';
}

const MAX_FILE_BYTES = 40 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string, extension: string): string {
  const base = name.replace(/\.[^.]+$/, '') || 'photo';
  return `${base}-clean.${extension}`;
}

/**
 * Перерисовывает изображение через canvas: браузер применяет поворот из EXIF,
 * а итоговый файл содержит только пиксели, без каких-либо метаданных.
 */
async function reencodeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('canvas');
    }
    context.drawImage(bitmap, 0, 0);
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.92),
    );
    if (!blob) {
      throw new Error('encode');
    }
    return blob;
  } finally {
    bitmap.close();
  }
}

export function ExifCleanerTool() {
  const { tx } = useLocalText();
  const inputId = useId();
  const [result, setResult] = useState<ProcessedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.cleanUrl);
    };
  }, [result]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    if (file.size > MAX_FILE_BYTES) {
      setError(
        tx(
          'Файл больше 40 МБ — выберите фото поменьше.',
          'The file is larger than 40 MB.',
        ),
      );
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError(
        tx(
          'Это не изображение. Поддерживаются JPEG, PNG и WebP.',
          'Not an image. JPEG, PNG and WebP are supported.',
        ),
      );
      return;
    }
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const summary = readJpegMetadata(bytes);
      let cleanBlob: Blob;
      let method: ProcessedImage['method'] = 'reencode';
      let extension = file.type === 'image/png' ? 'png' : 'jpg';

      // Для JPEG без поворота удаляем метаданные без потери качества
      const stripped =
        isJpeg(bytes) && (summary.orientation ?? 1) === 1
          ? stripJpegMetadata(bytes)
          : null;
      if (stripped) {
        cleanBlob = new Blob([stripped as BlobPart], { type: 'image/jpeg' });
        method = 'lossless';
        extension = 'jpg';
      } else {
        cleanBlob = await reencodeImage(file);
      }

      setResult({
        fileName: cleanFileName(file.name, extension),
        originalSize: file.size,
        summary,
        cleanBlob,
        cleanUrl: URL.createObjectURL(cleanBlob),
        method,
      });
    } catch {
      setError(
        tx(
          'Не получилось обработать файл. Формат HEIC поддерживается не во всех браузерах — сохраните фото как JPEG.',
          'Could not process the file. HEIC is not supported by every browser — export the photo as JPEG.',
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const summary = result?.summary;
  const sensitive = summary ? hasSensitiveMetadata(summary) : false;
  const mapLink = summary?.gps
    ? `https://www.openstreetmap.org/?mlat=${summary.gps.latitude}&mlon=${summary.gps.longitude}#map=16/${summary.gps.latitude}/${summary.gps.longitude}`
    : null;

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div>
          <label htmlFor={inputId} className={labelClass}>
            {tx(
              'Выберите фото с телефона или компьютера',
              'Choose a photo from your phone or computer',
            )}
          </label>
          <label
            htmlFor={inputId}
            className="mt-2 flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center transition-colors hover:border-[var(--accent-cyan)]"
          >
            <Upload className="h-6 w-6 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {busy
                ? tx('Обрабатываю…', 'Processing…')
                : tx('Нажмите, чтобы выбрать файл', 'Click to choose a file')}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {tx(
                'JPEG, PNG, WebP до 40 МБ. Файл не покидает браузер.',
                'JPEG, PNG, WebP up to 40 MB. The file never leaves your browser.',
              )}
            </span>
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            className="sr-only"
            onChange={(event) => void handleFile(event)}
          />
        </div>

        {error ? <VerdictBanner tone="danger" title={error} /> : null}

        {result && summary ? (
          <div className="space-y-4">
            {sensitive ? (
              <VerdictBanner
                tone={summary.gps ? 'danger' : 'caution'}
                title={
                  summary.gps
                    ? tx(
                        'В фото были GPS-координаты места съёмки',
                        'The photo contained GPS coordinates',
                      )
                    : tx(
                        'В фото были скрытые сведения об устройстве и дате',
                        'The photo contained hidden device and date info',
                      )
                }
              >
                {tx(
                  'Чистая копия ниже уже без этих данных. Публикуйте и отправляйте её.',
                  'The clean copy below has none of this data. Share that one instead.',
                )}
              </VerdictBanner>
            ) : (
              <VerdictBanner
                tone="safe"
                title={tx(
                  'Чувствительных метаданных не найдено',
                  'No sensitive metadata found',
                )}
              >
                {tx(
                  'Мы всё равно подготовили копию, перезаписанную без служебных блоков.',
                  'We still prepared a copy with all metadata blocks removed.',
                )}
              </VerdictBanner>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              {summary.gps ? (
                <div className={`${cardClass} sm:col-span-2`}>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-red)]">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {tx('Координаты', 'Coordinates')}
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                    {summary.gps.latitude}, {summary.gps.longitude}
                    {mapLink ? (
                      <a
                        href={mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-xs font-semibold text-[var(--accent-cyan)] underline"
                      >
                        {tx('показать на карте', 'show on map')}
                      </a>
                    ) : null}
                  </dd>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {tx(
                      'Так любой, кто получил оригинал файлом, может найти ваш дом, школу или работу.',
                      'Anyone who receives the original file can find your home, school or office.',
                    )}
                  </p>
                </div>
              ) : null}
              {summary.make || summary.model ? (
                <div className={cardClass}>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {tx('Устройство', 'Device')}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {[summary.make, summary.model].filter(Boolean).join(' ')}
                  </dd>
                </div>
              ) : null}
              {summary.dateTimeOriginal || summary.dateTime ? (
                <div className={cardClass}>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {tx('Дата съёмки', 'Date taken')}
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                    {summary.dateTimeOriginal ?? summary.dateTime}
                  </dd>
                </div>
              ) : null}
              {summary.software ? (
                <div className={cardClass}>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {tx('Программа', 'Software')}
                  </dt>
                  <dd className="mt-1 text-sm text-[var(--text-primary)]">
                    {summary.software}
                  </dd>
                </div>
              ) : null}
              <div className={cardClass}>
                <dt className="text-xs text-[var(--text-muted)]">
                  {tx('Размер', 'Size')}
                </dt>
                <dd className="mt-1 text-sm text-[var(--text-primary)]">
                  {formatBytes(result.originalSize)} →{' '}
                  {formatBytes(result.cleanBlob.size)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={result.cleanUrl}
                download={result.fileName}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--cta-bg)] px-5 py-2 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-bg-hover)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {tx('Скачать чистую копию', 'Download clean copy')}
              </a>
              <CyberButton
                variant="ghost"
                size="sm"
                onClick={() => setResult(null)}
                leftIcon={<ImageOff className="h-4 w-4" aria-hidden="true" />}
              >
                {tx('Очистить', 'Clear')}
              </CyberButton>
              <span className="text-xs text-[var(--text-muted)]">
                {result.method === 'lossless'
                  ? tx(
                      'Метаданные вырезаны без потери качества.',
                      'Metadata removed without quality loss.',
                    )
                  : tx(
                      'Фото перерисовано без метаданных (качество 92%).',
                      'Photo re-encoded without metadata (92% quality).',
                    )}
              </span>
            </div>
          </div>
        ) : null}

        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx('Чтобы не очищать каждый раз', 'To avoid cleaning every time')}
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              {tx(
                'iPhone: Настройки → Конфиденциальность → Службы геолокации → Камера → «Никогда».',
                'iPhone: Settings → Privacy → Location Services → Camera → “Never”.',
              )}
            </li>
            <li>
              {tx(
                'iPhone при отправке: в окне «Поделиться» нажмите «Параметры» и выключите «Геопозиция».',
                'iPhone when sharing: tap “Options” in the share sheet and turn off “Location”.',
              )}
            </li>
            <li>
              {tx(
                'Android: Камера → Настройки → выключите «Теги местоположения» (название зависит от производителя).',
                'Android: Camera → Settings → turn off “Location tags” (name varies by vendor).',
              )}
            </li>
            <li>
              {tx(
                'Мессенджеры сжимают фото и обычно удаляют EXIF, но при отправке «файлом» оригинал уходит целиком.',
                'Messengers usually strip EXIF from compressed photos, but sending “as a file” keeps the original.',
              )}
            </li>
          </ul>
        </div>
      </div>
    </HudPanel>
  );
}
