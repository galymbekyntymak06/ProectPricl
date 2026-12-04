export interface PdfBreakdownRow {
  label: string;
  score: number;
  weightLabel: string;
  statusLabel: string;
}

export interface PdfRecommendationRow {
  priorityLabel: string;
  title: string;
  body: string;
}

export interface PdfReportContent {
  brandTitle: string;
  reportTitle: string;
  generatedAtLabel: string;
  privacyGuarantee: string;
  overallLabel: string;
  overallScore: number;
  levelLabel: string;
  breakdownHeading: string;
  breakdownRows: readonly PdfBreakdownRow[];
  scannerHeading: string;
  scannerLines: readonly string[];
  recommendationsHeading: string;
  recommendations: readonly PdfRecommendationRow[];
  footerNote: string;
}

interface JpegPagePayload {
  width: number;
  height: number;
  jpegBytes: Uint8Array;
}

/** Преобразует base64-строку из data URL в массив байтов */
function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Переносит текст по словам под заданную ширину на Canvas */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) {
    return [''];
  }
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Упаковывает JPEG-страницы в валидный однофайловый PDF 1.4 целиком в памяти браузера.
 * Такой способ гарантирует точное отображение кириллицы без загрузки тяжёлых шрифтов.
 */
export function assemblePdfFromJpegPages(pages: readonly JpegPagePayload[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushStr = (text: string) => pushBytes(encoder.encode(text));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageObjectIds: number[] = [];
  let nextObjId = 3; // 1 = Catalog, 2 = Pages

  const pageDefinitions = pages.map((page) => {
    const pageId = nextObjId++;
    const contentId = nextObjId++;
    const imageId = nextObjId++;
    pageObjectIds.push(pageId);
    return { page, pageId, contentId, imageId };
  });

  // Obj 1: Catalog
  offsets[1] = byteLength;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets[2] = byteLength;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>\nendobj\n`,
  );

  // Страницы A4 в пунктах (595.28 x 841.89)
  const ptWidth = '595.28';
  const ptHeight = '841.89';

  for (const def of pageDefinitions) {
    const contentStream = `q\n${ptWidth} 0 0 ${ptHeight} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);

    offsets[def.pageId] = byteLength;
    pushStr(
      `${def.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptWidth} ${ptHeight}] /Resources << /XObject << /Im0 ${def.imageId} 0 R >> >> /Contents ${def.contentId} 0 R >>\nendobj\n`,
    );

    offsets[def.contentId] = byteLength;
    pushStr(`${def.contentId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('\nendstream\nendobj\n');

    offsets[def.imageId] = byteLength;
    pushStr(
      `${def.imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${def.page.width} /Height ${def.page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${def.page.jpegBytes.length} >>\nstream\n`,
    );
    pushBytes(def.page.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = byteLength;
  pushStr(`xref\n0 ${nextObjId}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < nextObjId; i++) {
    const offStr = String(offsets[i] ?? 0).padStart(10, '0');
    pushStr(`${offStr} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${nextObjId} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  const merged = new Uint8Array(byteLength);
  let cursor = 0;
  for (const chunk of chunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }
  return merged;
}

/** Минимальный текстовый PDF 1.4 как резерв для сред без 2D Canvas (например, jsdom в тестах) */
function buildFallbackTextPdf(content: PdfReportContent): Uint8Array {
  const encoder = new TextEncoder();
  const safeAscii = (raw: string) =>
    raw.replace(/[^\x20-\x7E]/g, '?').replace(/[()\\]/g, '\\$&');

  const streamText = [
    'BT',
    '/F1 16 Tf',
    '48 790 Td',
    `(${safeAscii(content.reportTitle)}) Tj`,
    '/F1 12 Tf',
    '0 -28 Td',
    `(${safeAscii(`${content.overallLabel}: ${content.overallScore}/100 - ${content.levelLabel}`)}) Tj`,
    '0 -22 Td',
    `(${safeAscii(content.generatedAtLabel)}) Tj`,
    'ET',
  ].join('\n');

  const body =
    `%PDF-1.4\n` +
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n` +
    `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n` +
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n` +
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n` +
    `5 0 obj\n<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream\nendobj\n` +
    `trailer\n<< /Root 1 0 R >>\n%%EOF\n`;

  return encoder.encode(body);
}

/** Отрисовывает аккуратный светлый лист A4 на Canvas (1240x1754) и конвертирует его в JPEG */
function renderReportCanvasPage(content: PdfReportContent): JpegPagePayload | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) {
    return null;
  }

  // Белый фон листа для удобной печати и чтения
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Верхняя акцентная полоса
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, 168);

  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 162, width, 6);

  ctx.fillStyle = '#22d3ee';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.brandTitle.toUpperCase(), 72, 58);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.reportTitle, 72, 108);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.generatedAtLabel, 72, 142);

  // Плашка локальной обработки
  ctx.fillStyle = '#ecfdf5';
  ctx.fillRect(72, 200, width - 144, 52);
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 200, width - 144, 52);

  ctx.fillStyle = '#047857';
  ctx.font = '600 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.privacyGuarantee, 94, 234);

  // Карточка индекса приватности
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(72, 282, width - 144, 224);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 282, width - 144, 224);

  // Круговой индикатор
  const cx = 196;
  const cy = 394;
  const radius = 74;

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 16;
  ctx.stroke();

  const startAngle = -Math.PI / 2;
  const endAngle =
    startAngle + (Math.PI * 2 * Math.max(0, Math.min(100, content.overallScore))) / 100;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle =
    content.overallScore >= 75
      ? '#059669'
      : content.overallScore >= 40
        ? '#0891b2'
        : '#d97706';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 44px system-ui, -apple-system, sans-serif';
  const scoreStr = String(content.overallScore);
  const scoreMetrics = ctx.measureText(scoreStr);
  ctx.fillText(scoreStr, cx - scoreMetrics.width / 2, cy + 12);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  const outOfStr = '/ 100';
  const outOfMetrics = ctx.measureText(outOfStr);
  ctx.fillText(outOfStr, cx - outOfMetrics.width / 2, cy + 38);

  ctx.fillStyle = '#475569';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.overallLabel, 310, 344);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.levelLabel, 310, 392);

  ctx.fillStyle = '#475569';
  ctx.font = '400 20px system-ui, -apple-system, sans-serif';
  const summaryNoteLines = wrapCanvasText(ctx, content.footerNote, width - 410);
  summaryNoteLines.slice(0, 2).forEach((line, idx) => {
    ctx!.fillText(line, 310, 434 + idx * 28);
  });

  // Секция 1: Разбивка по трём модулям
  let y = 556;
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.breakdownHeading, 72, y);
  y += 28;

  for (const row of content.breakdownRows) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(72, y, width - 144, 92);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, y, width - 144, 92);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(row.label, 96, y + 36);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${row.weightLabel} · ${row.statusLabel}`, 96, y + 68);

    ctx.fillStyle = '#0891b2';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    const valText = `${row.score} / 100`;
    const valW = ctx.measureText(valText).width;
    ctx.fillText(valText, width - 96 - valW, y + 40);

    // Мини-шкала прогресса
    const barW = 240;
    const barX = width - 96 - barW;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(barX, y + 58, barW, 12);
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(
      barX,
      y + 58,
      Math.round((barW * Math.max(0, Math.min(100, row.score))) / 100),
      12,
    );

    y += 108;
  }

  // Секция 2: Техническая сводка сканера
  y += 22;
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.scannerHeading, 72, y);
  y += 26;

  const boxHeight = Math.max(88, content.scannerLines.length * 32 + 28);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(72, y, width - 144, boxHeight);
  ctx.strokeStyle = '#e2e8f0';
  ctx.strokeRect(72, y, width - 144, boxHeight);

  ctx.fillStyle = '#334155';
  ctx.font = '400 20px system-ui, -apple-system, sans-serif';
  content.scannerLines.forEach((line, idx) => {
    ctx!.fillText(line, 96, y + 38 + idx * 32);
  });
  y += boxHeight + 42;

  // Секция 3: Персональные рекомендации
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.recommendationsHeading, 72, y);
  y += 30;

  for (const rec of content.recommendations.slice(0, 4)) {
    if (y > height - 170) {
      break;
    }
    ctx.fillStyle = '#0891b2';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`[${rec.priorityLabel}]`, 72, y);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(rec.title, 72, y + 28);

    ctx.fillStyle = '#475569';
    ctx.font = '400 19px system-ui, -apple-system, sans-serif';
    const bodyLines = wrapCanvasText(ctx, rec.body, width - 144);
    bodyLines.slice(0, 2).forEach((line, idx) => {
      ctx!.fillText(line, 72, y + 56 + idx * 26);
    });

    y += 58 + Math.min(2, bodyLines.length) * 26 + 20;
  }

  // Нижний колонтитул
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(72, height - 86);
  ctx.lineTo(width - 72, height - 86);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = '400 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(content.privacyGuarantee, 72, height - 48);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  if (!dataUrl.startsWith('data:image/jpeg')) {
    return null;
  }

  return {
    width,
    height,
    jpegBytes: dataUrlToUint8Array(dataUrl),
  };
}

/**
 * Генерирует PDF-отчёт полностью на стороне браузера и возвращает Blob с типом application/pdf.
 */
export function generatePrivacyPdfBlob(content: PdfReportContent): Blob {
  const renderedPage = renderReportCanvasPage(content);
  const pdfBytes = renderedPage
    ? assemblePdfFromJpegPages([renderedPage])
    : buildFallbackTextPdf(content);

  const arrayBuffer = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength,
  ) as ArrayBuffer;

  return new Blob([arrayBuffer], { type: 'application/pdf' });
}

/**
 * Запускает скачивание сгенерированного Blob-файла через временную ссылку без window.open.
 */
export function downloadBlobFile(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}
