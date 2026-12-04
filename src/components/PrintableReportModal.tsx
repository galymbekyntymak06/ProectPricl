import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Download, FileCode2, Info, Printer, X } from 'lucide-react';
import type { PdfReportContent } from '@/utils/pdfReport';
import type { PrintTriggerResult } from '@/utils/printReport';

interface PrintableReportModalProps {
  isOpen: boolean;
  content: PdfReportContent | null;
  blockedByIframe: boolean;
  onClose: () => void;
  onRetryPrint: () => PrintTriggerResult | void;
  onDownloadPdf: () => void;
  onDownloadHtml: () => void;
}

/**
 * Окно предпросмотра печатной версии (лист A4) для случаев,
 * когда встроенный iframe запрещает прямой вызов window.print(),
 * а также для предпросмотра личного отчёта перед печатью или сохранением.
 */
export function PrintableReportModal({
  isOpen,
  content,
  blockedByIframe,
  onClose,
  onRetryPrint,
  onDownloadPdf,
  onDownloadHtml,
}: PrintableReportModalProps) {
  const { t } = useTranslation();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [fallbackStatusActive, setFallbackStatusActive] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setFallbackStatusActive(false);
      return;
    }
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !content) {
    return null;
  }

  const handlePrintNowClick = () => {
    const result = onRetryPrint();
    if (result && !result.nativeDialogOpened) {
      setFallbackStatusActive(true);
      onDownloadHtml();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6 print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-preview-dialog-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl print:max-h-none print:border-0 print:shadow-none">
        {/* Верхняя панель управления предпросмотром (скрывается при печати) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-4 py-3 sm:px-6 print:hidden">
          <div>
            <h2
              id="print-preview-dialog-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              {t('report.printPreview.title')}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {blockedByIframe
                ? t('report.printPreview.iframeHint')
                : t('report.printPreview.readyHint')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintNowClick}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--cta-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)]"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('report.printPreview.printNow')}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-accent)]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('report.downloadPdf')}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadHtml}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-accent)]"
            >
              <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('report.printPreview.downloadHtml')}</span>
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={t('nav.closeMenu')}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Статус автосохранения печатного файла или подсказка Ctrl+P для встроенного окна */}
        {fallbackStatusActive ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 border-b border-[var(--accent-green-border)] bg-[var(--accent-green-soft)] px-4 py-2.5 text-xs text-[var(--text-primary)] sm:px-6 print:hidden"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-green)]"
              aria-hidden="true"
            />
            <span>{t('report.printPreview.printNowBlockedNotice')}</span>
          </div>
        ) : blockedByIframe ? (
          <div className="flex items-start gap-2.5 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-[var(--text-primary)] sm:px-6 print:hidden">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]"
              aria-hidden="true"
            />
            <span>{t('report.printPreview.shortcutTip')}</span>
          </div>
        ) : null}

        {/* Прокручиваемый белый лист документа A4 */}
        <div className="overflow-y-auto bg-slate-200 p-4 sm:p-6 dark:bg-slate-900/70 print:overflow-visible print:bg-white print:p-0">
          <div className="mx-auto max-w-3xl rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-md sm:p-8 print:border-0 print:p-0 print:shadow-none">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-slate-900 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {content.brandTitle}
                </p>
                <h3 className="mt-0.5 text-xl font-bold text-slate-950">
                  {content.reportTitle}
                </h3>
              </div>
              <p className="text-xs text-slate-600">{content.generatedAtLabel}</p>
            </div>

            <p className="mt-4 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800">
              {content.privacyGuarantee}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-300 bg-white p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {content.overallLabel}
                </p>
                <p className="mt-1 text-lg font-bold text-slate-950">
                  {content.levelLabel}
                </p>
              </div>
              <div
                className="text-4xl font-extrabold text-slate-950"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {content.overallScore}/100
              </div>
            </div>

            <div className="mt-6">
              <h4 className="border-b border-slate-200 pb-1.5 text-sm font-bold text-slate-950">
                {content.breakdownHeading}
              </h4>
              <div className="mt-3 space-y-2.5">
                {content.breakdownRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{row.label}</p>
                      <p className="text-xs text-slate-600">
                        {row.weightLabel} · {row.statusLabel}
                      </p>
                    </div>
                    <span
                      className="text-sm font-bold text-slate-950"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {row.score}/100
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h4 className="border-b border-slate-200 pb-1.5 text-sm font-bold text-slate-950">
                {content.scannerHeading}
              </h4>
              <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-slate-700">
                {content.scannerLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              <h4 className="border-b border-slate-200 pb-1.5 text-sm font-bold text-slate-950">
                {content.recommendationsHeading}
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {content.recommendations.map((rec) => (
                  <article
                    key={rec.title}
                    className="rounded-lg border border-slate-200 p-3"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {rec.priorityLabel}
                    </p>
                    <h5 className="mt-1 text-sm font-semibold text-slate-900">
                      {rec.title}
                    </h5>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {rec.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <p className="mt-6 border-t border-slate-200 pt-3 text-xs text-slate-600">
              {content.footerNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
