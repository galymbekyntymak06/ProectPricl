import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Fingerprint,
  HelpCircle,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PrintableReportModal } from '@/components/PrintableReportModal';
import { CHECKLIST_ITEMS } from '@/data/questData';
import { PrivacyIndexGauge } from '@/features/report/PrivacyIndexGauge';
import { useQuestStore } from '@/store/useQuestStore';
import { useScannerStore } from '@/store/useScannerStore';
import { useToolsStore } from '@/store/useToolsStore';
import {
  downloadBlobFile,
  generatePrivacyPdfBlob,
  type PdfReportContent,
} from '@/utils/pdfReport';
import { downloadPrintableHtmlReport, triggerBrowserPrint } from '@/utils/printReport';
import { computePrivacyIndex } from '@/utils/privacyIndex';

/**
 * Страница /report: общий индекс приватности (0–100), разбивка по трём модулям,
 * вклад инструментов (/tools) и локальная генерация PDF-отчёта в браузере.
 */
export function ReportPage() {
  const { t, i18n } = useTranslation();
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'downloaded'>('idle');
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [printBlockedInIframe, setPrintBlockedInIframe] = useState(false);

  const browserInfo = useScannerStore((s) => s.browserInfo);
  const fingerprint = useScannerStore((s) => s.fingerprint);
  const questScore = useQuestStore((s) => s.score);
  const questMaxScore = useQuestStore((s) => s.maxScore);
  const questCompleted = useQuestStore((s) => s.isCompleted);
  const checkedChecklistIds = useQuestStore((s) => s.checkedChecklistIds);
  const completedToolIds = useToolsStore((s) => s.completedToolIds);

  const report = useMemo(
    () =>
      computePrivacyIndex({
        fingerprint,
        browserInfo,
        questScore,
        questMaxScore,
        questCompleted,
        checkedChecklistIds,
        totalChecklistCount: CHECKLIST_ITEMS.length,
        completedToolIds,
      }),
    [
      fingerprint,
      browserInfo,
      questScore,
      questMaxScore,
      questCompleted,
      checkedChecklistIds,
      completedToolIds,
    ],
  );

  const buildCurrentPdfContent = (): PdfReportContent => {
    const now = new Date();
    const formattedDate = new Intl.DateTimeFormat(
      i18n.language.startsWith('en') ? 'en-US' : 'ru-RU',
      { dateStyle: 'long', timeStyle: 'short' },
    ).format(now);

    const scannerLines: string[] =
      fingerprint && browserInfo
        ? [
            `${t('scanner.items.browserOs.title')}: ${browserInfo.browserName} / ${browserInfo.osName}`,
            `${t('scanner.items.timezone.title')}: ${browserInfo.timezone ?? t('scanner.unavailable')}`,
            `${t('scanner.fingerprint.hashLabel')}: ${fingerprint.hash}`,
            `${t('scanner.fingerprint.uniquenessTitle')}: ${fingerprint.uniquenessPercent}% (${t(`scanner.fingerprint.levels.${fingerprint.uniquenessLevel}`)})`,
          ]
        : [t('report.pdf.scannerNotRun')];

    return {
      brandTitle: t('app.brand'),
      reportTitle: t('report.title'),
      generatedAtLabel: `${t('report.pdf.generatedAt')}: ${formattedDate}`,
      privacyGuarantee: t('report.localNotice'),
      overallLabel: t('report.indexLabel'),
      overallScore: report.overallScore,
      levelLabel: t(`report.levels.${report.level}.title`),
      breakdownHeading: t('report.breakdown.heading'),
      breakdownRows: [
        {
          label: t('report.breakdown.fingerprint.title'),
          score: report.breakdown.fingerprint.score,
          weightLabel: `${t('report.weightLabel')} ${Math.round(report.breakdown.fingerprint.weight * 100)}%`,
          statusLabel: report.breakdown.fingerprint.completed
            ? t('report.status.ready')
            : t('report.status.pending'),
        },
        {
          label: t('report.breakdown.quest.title'),
          score: report.breakdown.quest.score,
          weightLabel: `${t('report.weightLabel')} ${Math.round(report.breakdown.quest.weight * 100)}%`,
          statusLabel: report.breakdown.quest.completed
            ? `${questScore}/${questMaxScore}`
            : t('report.status.pending'),
        },
        {
          label: t('report.breakdown.checklist.title'),
          score: report.breakdown.checklist.score,
          weightLabel: `${t('report.weightLabel')} ${Math.round(report.breakdown.checklist.weight * 100)}%`,
          statusLabel: `${checkedChecklistIds.length}/${CHECKLIST_ITEMS.length}`,
        },
      ],
      scannerHeading: t('report.pdf.scannerSummaryHeading'),
      scannerLines,
      recommendationsHeading: t('report.recommendations.heading'),
      recommendations: report.recommendations.map((rec) => ({
        priorityLabel: t(`report.recommendations.priority.${rec.priority}`),
        title: t(rec.titleKey),
        body: t(rec.bodyKey),
      })),
      footerNote: t(`report.levels.${report.level}.summary`),
    };
  };

  const handleDownloadPdf = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const blob = generatePrivacyPdfBlob(buildCurrentPdfContent());
    downloadBlobFile(blob, `privacy-report-${dateStamp}.pdf`);
    setPdfStatus('downloaded');
    window.setTimeout(() => setPdfStatus('idle'), 3500);
  };

  const handleDownloadPrintableHtml = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const lang = i18n.language.startsWith('en') ? 'en' : 'ru';
    downloadPrintableHtmlReport(
      buildCurrentPdfContent(),
      t('report.printPreview.printNow'),
      `privacy-report-print-${dateStamp}.html`,
      lang,
    );
  };

  const handlePrint = () => {
    const result = triggerBrowserPrint();
    if (!result.nativeDialogOpened) {
      setPrintBlockedInIframe(result.blockedInIframe);
      setPrintPreviewOpen(true);
    }
  };

  const formattedNow = new Intl.DateTimeFormat(
    i18n.language.startsWith('en') ? 'en-US' : 'ru-RU',
    { dateStyle: 'long', timeStyle: 'short' },
  ).format(new Date());

  const levelBadgeStyles =
    report.level === 'protected'
      ? 'border-[var(--accent-green)]/40 bg-[var(--accent-green-soft)] text-[var(--accent-green)]'
      : report.level === 'moderate'
        ? 'border-[var(--border-accent)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
        : 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300';

  const LevelIcon =
    report.level === 'protected'
      ? ShieldCheck
      : report.level === 'moderate'
        ? Sparkles
        : ShieldAlert;

  return (
    <>
      <section
        className={`mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 print:px-0 print:py-0 ${printPreviewOpen ? 'print:hidden' : ''}`}
      >
        {/* Шапка документа только для печатной версии */}
        <div className="mb-6 hidden items-baseline justify-between border-b border-slate-300 pb-3 print:flex">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {t('app.brand')} — {t('app.fullTitle')}
            </p>
            <p className="mt-0.5 text-sm font-bold text-black">{t('report.title')}</p>
          </div>
          <p className="text-xs text-slate-600">
            {t('report.pdf.generatedAt')}: {formattedNow}
          </p>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--accent-green)]">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('report.localNotice')}</span>
            </p>

            <h1
              className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              {t('report.title')}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
              {t('report.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--cta-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)]"
            >
              {pdfStatus === 'downloaded' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {pdfStatus === 'downloaded'
                  ? t('report.pdfDownloaded')
                  : t('report.downloadPdf')}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-accent)] hover:bg-[var(--bg-glass-hover)]"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('report.printReport')}</span>
            </button>
          </div>
        </div>

        {/* Главная карточка индекса и разбивки */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-panel flex flex-col items-center justify-between rounded-2xl p-6 text-center sm:p-8 lg:col-span-5 print:break-inside-avoid">
            <div className="w-full">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--text-muted)]">
                <span>{t('report.indexLabel')}</span>
                <span
                  className="whitespace-nowrap"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {t('report.modulesActive', { count: report.completedModulesCount })}
                </span>
              </div>

              <div className="mt-6 flex justify-center">
                <PrivacyIndexGauge score={report.overallScore} level={report.level} />
              </div>
            </div>

            <div className="mt-6 w-full space-y-3">
              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${levelBadgeStyles}`}
              >
                <LevelIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t(`report.levels.${report.level}.title`)}</span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(`report.levels.${report.level}.summary`)}
              </p>
            </div>
          </div>

          {/* Разбивка по трём модулям */}
          <div className="glass-panel flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                  {t('report.breakdown.heading')}
                </h2>
                <span className="text-xs text-[var(--text-muted)]">
                  {t('report.breakdown.formulaNote')}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {/* Блок 1: Сканер и отпечаток */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]">
                        <Fingerprint className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {t('report.breakdown.fingerprint.title')}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {report.breakdown.fingerprint.completed && fingerprint
                            ? t('report.breakdown.fingerprint.detailReady', {
                                uniqueness: fingerprint.uniquenessPercent,
                              })
                            : t('report.breakdown.fingerprint.detailPending')}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className="text-lg font-bold text-[var(--text-primary)]"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {report.breakdown.fingerprint.score}/100
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t('report.weightLabel')}{' '}
                        {Math.round(report.breakdown.fingerprint.weight * 100)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-cyan)] transition-all duration-500"
                      style={{ width: `${report.breakdown.fingerprint.score}%` }}
                    />
                  </div>

                  {!report.breakdown.fingerprint.completed && (
                    <Link
                      to="/scanner"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)] hover:underline print:hidden"
                    >
                      <span>{t('report.breakdown.fingerprint.cta')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {/* Блок 2: Квест */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-violet-soft)] text-[var(--accent-violet)]">
                        <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {t('report.breakdown.quest.title')}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {report.breakdown.quest.completed
                            ? t('report.breakdown.quest.detailReady', {
                                score: questScore,
                                max: questMaxScore,
                              })
                            : t('report.breakdown.quest.detailPending')}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className="text-lg font-bold text-[var(--text-primary)]"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {report.breakdown.quest.score}/100
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t('report.weightLabel')}{' '}
                        {Math.round(report.breakdown.quest.weight * 100)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-violet)] transition-all duration-500"
                      style={{ width: `${report.breakdown.quest.score}%` }}
                    />
                  </div>

                  {!report.breakdown.quest.completed && (
                    <Link
                      to="/quest"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-violet)] hover:underline print:hidden"
                    >
                      <span>{t('report.breakdown.quest.cta')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {/* Блок 3: Чек-лист */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-green-soft)] text-[var(--accent-green)]">
                        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {t('report.breakdown.checklist.title')}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {t('report.breakdown.checklist.detail', {
                            done: checkedChecklistIds.length,
                            total: CHECKLIST_ITEMS.length,
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className="text-lg font-bold text-[var(--text-primary)]"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {report.breakdown.checklist.score}/100
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t('report.weightLabel')}{' '}
                        {Math.round(report.breakdown.checklist.weight * 100)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-green)] transition-all duration-500"
                      style={{ width: `${report.breakdown.checklist.score}%` }}
                    />
                  </div>

                  {checkedChecklistIds.length < CHECKLIST_ITEMS.length && (
                    <Link
                      to="/quest#privacy-checklist-section"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-green)] hover:underline print:hidden"
                    >
                      <span>{t('report.breakdown.checklist.cta')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Персональные рекомендации */}
        <div className="mt-10">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
              {t('report.recommendations.heading')}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {t('report.recommendations.subtitle')}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {report.recommendations.map((rec) => {
              const PriorityIcon =
                rec.priority === 'high'
                  ? AlertTriangle
                  : rec.priority === 'medium'
                    ? Sparkles
                    : CheckCircle2;
              const priorityClass =
                rec.priority === 'high'
                  ? 'text-amber-600 dark:text-amber-300'
                  : rec.priority === 'medium'
                    ? 'text-[var(--accent-cyan)]'
                    : 'text-[var(--accent-green)]';

              return (
                <article
                  key={rec.id}
                  className="glass-panel flex flex-col justify-between rounded-2xl p-5 print:break-inside-avoid"
                >
                  <div>
                    <div
                      className={`flex items-center gap-2 text-xs font-semibold ${priorityClass}`}
                    >
                      <PriorityIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t(`report.recommendations.priority.${rec.priority}`)}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-semibold text-[var(--text-primary)]">
                      {t(rec.titleKey)}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {t(rec.bodyKey)}
                    </p>
                  </div>

                  <div className="mt-4 pt-2 print:hidden">
                    <Link
                      to={rec.actionRoute}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
                    >
                      <span>{t('report.recommendations.actionLink')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <PrintableReportModal
        isOpen={printPreviewOpen}
        content={printPreviewOpen ? buildCurrentPdfContent() : null}
        blockedByIframe={printBlockedInIframe}
        onClose={() => setPrintPreviewOpen(false)}
        onRetryPrint={() => triggerBrowserPrint()}
        onDownloadPdf={handleDownloadPdf}
        onDownloadHtml={handleDownloadPrintableHtml}
      />
    </>
  );
}
