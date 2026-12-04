import { downloadBlobFile, type PdfReportContent } from '@/utils/pdfReport';

export interface PrintTriggerResult {
  nativeDialogOpened: boolean;
  blockedInIframe: boolean;
}

/** Безопасное экранирование HTML-сущностей перед подстановкой в документ печати */
export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Запускает window.print() и определяет, не заблокирован ли вызов песочницей iframe.
 * В sandbox-iframe без allow-modals браузер молча игнорирует window.print() без события beforeprint.
 */
export function triggerBrowserPrint(): PrintTriggerResult {
  if (typeof window === 'undefined' || typeof window.print !== 'function') {
    return { nativeDialogOpened: false, blockedInIframe: true };
  }

  let inIframe = false;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }

  let beforePrintFired = false;
  const onBeforePrint = () => {
    beforePrintFired = true;
  };

  window.addEventListener('beforeprint', onBeforePrint, { once: true });
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    window.print();
  } catch {
    window.removeEventListener('beforeprint', onBeforePrint);
    return { nativeDialogOpened: false, blockedInIframe: true };
  }

  window.removeEventListener('beforeprint', onBeforePrint);
  const elapsed =
    (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;

  // Если диалог печати заблокировал поток (elapsed >= 35) или сработал beforeprint — печать открылась
  const nativeDialogOpened = beforePrintFired || elapsed >= 35;
  return {
    nativeDialogOpened,
    blockedInIframe: inIframe && !nativeDialogOpened,
  };
}

/** Формирует автономную чёрно-белую HTML-страницу A4 для печати без внешних зависимостей */
export function buildPrintableReportHtml(
  content: PdfReportContent,
  printButtonLabel: string,
  lang: 'ru' | 'en' = 'ru',
): string {
  const breakdownHtml = content.breakdownRows
    .map(
      (row) => `
      <div class="row-card">
        <div>
          <div class="row-title">${escapeHtml(row.label)}</div>
          <div class="row-meta">${escapeHtml(row.weightLabel)} · ${escapeHtml(row.statusLabel)}</div>
        </div>
        <div class="row-score">${row.score}/100</div>
      </div>`,
    )
    .join('\n');

  const scannerHtml = content.scannerLines
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('\n');

  const recHtml = content.recommendations
    .map(
      (rec) => `
      <article class="rec-card">
        <div class="rec-priority">${escapeHtml(rec.priorityLabel)}</div>
        <h3>${escapeHtml(rec.title)}</h3>
        <p>${escapeHtml(rec.body)}</p>
      </article>`,
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(content.brandTitle)} — ${escapeHtml(content.reportTitle)}</title>
  <style>
    @page { margin: 14mm; size: A4; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
      background: #ffffff;
      color: #0f172a;
      line-height: 1.5;
    }
    .toolbar {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    .toolbar button {
      border: 1px solid #0f172a;
      background: #0f172a;
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
    }
    .sheet { max-width: 840px; margin: 0 auto; }
    header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .brand { font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #475569; }
    h1 { margin: 4px 0 6px; font-size: 24px; }
    .meta { font-size: 13px; color: #475569; }
    .notice {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13px;
      margin-bottom: 18px;
    }
    .summary {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border: 1px solid #94a3b8;
      border-radius: 10px;
      padding: 16px 20px;
      margin-bottom: 20px;
    }
    .score-big { font-size: 40px; font-weight: 800; }
    h2 { font-size: 17px; margin: 20px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .row-card, .rec-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 10px;
      break-inside: avoid;
    }
    .row-card { display: flex; justify-content: space-between; align-items: center; }
    .row-title { font-weight: 600; font-size: 14px; }
    .row-meta { font-size: 12px; color: #475569; margin-top: 2px; }
    .row-score { font-weight: 700; font-size: 16px; }
    .rec-priority { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #334155; }
    .rec-card h3 { margin: 4px 0; font-size: 15px; }
    .rec-card p { margin: 0; font-size: 13px; color: #334155; }
    ul { margin: 8px 0 0; padding-left: 20px; font-size: 13px; }
    footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 12px; color: #475569; }
    @media print {
      body { padding: 0; }
      .toolbar { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="toolbar">
      <button type="button" onclick="window.print()">${escapeHtml(printButtonLabel)}</button>
    </div>
    <header>
      <div class="brand">${escapeHtml(content.brandTitle)}</div>
      <h1>${escapeHtml(content.reportTitle)}</h1>
      <div class="meta">${escapeHtml(content.generatedAtLabel)}</div>
    </header>
    <div class="notice">${escapeHtml(content.privacyGuarantee)}</div>
    <section class="summary">
      <div>
        <div class="meta">${escapeHtml(content.overallLabel)}</div>
        <div style="font-size: 20px; font-weight: 700;">${escapeHtml(content.levelLabel)}</div>
      </div>
      <div class="score-big">${content.overallScore}/100</div>
    </section>
    <h2>${escapeHtml(content.breakdownHeading)}</h2>
    ${breakdownHtml}
    <h2>${escapeHtml(content.scannerHeading)}</h2>
    <ul>${scannerHtml}</ul>
    <h2>${escapeHtml(content.recommendationsHeading)}</h2>
    ${recHtml}
    <footer>${escapeHtml(content.footerNote)}</footer>
  </div>
</body>
</html>`;
}

/** Скачивает готовый к печати автономный HTML-документ без window.open */
export function downloadPrintableHtmlReport(
  content: PdfReportContent,
  printButtonLabel: string,
  filename: string,
  lang: 'ru' | 'en' = 'ru',
): void {
  const html = buildPrintableReportHtml(content, printButtonLabel, lang);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlobFile(blob, filename);
}
