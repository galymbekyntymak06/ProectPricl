import { useTranslation } from 'react-i18next';
import { BookOpen, Cpu, ExternalLink, Layers, Lock } from 'lucide-react';

const METHODOLOGY_MODULES = ['scanner', 'password', 'simulator', 'privacyIndex'] as const;

const BROWSER_APIS = [
  'navigatorUa',
  'languagesTimezone',
  'screenDisplay',
  'hardwareHints',
  'batteryNetwork',
  'canvas2d',
  'webgl',
  'matchMedia',
  'localStorage',
  'pwaSw',
] as const;

const FACT_SOURCES = [
  { key: 'eff', url: 'https://coveryourtracks.eff.org/' },
  { key: 'mdn', url: 'https://developer.mozilla.org/en-US/docs/Web/API' },
  {
    key: 'w3c',
    url: 'https://www.w3.org/TR/fingerprinting-guidance/',
  },
  {
    key: 'owasp',
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
  },
  { key: 'gdpr', url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj' },
  {
    key: 'lawsCis',
    url: 'https://adilet.zan.kz/rus/docs/Z1300000094',
  },
] as const;

/**
 * Страница /sources: открытая методология каждого модуля расчёта,
 * полный перечень используемых браузерных Web API и проверенные источники фактов.
 */
export function SourcesPage() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="max-w-3xl">
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--accent-green)]">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('sources.localNotice')}</span>
        </p>

        <h1
          className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {t('sources.title')}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t('sources.subtitle')}
        </p>
      </div>

      {/* Методология расчётов по каждому модулю */}
      <div className="mt-10">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[var(--accent-cyan)]" aria-hidden="true" />
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('sources.methodology.heading')}
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {METHODOLOGY_MODULES.map((mod) => (
            <article key={mod} className="glass-panel rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {t(`sources.methodology.items.${mod}.title`)}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(`sources.methodology.items.${mod}.body`)}
              </p>
              <p className="mt-3 border-t border-[var(--border-subtle)] pt-3 font-mono text-xs text-[var(--accent-cyan)]">
                {t(`sources.methodology.items.${mod}.formula`)}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Список используемых браузерных Web API */}
      <div className="mt-12">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-[var(--accent-violet)]" aria-hidden="true" />
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('sources.apis.heading')}
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {t('sources.apis.subtitle')}
        </p>

        <div className="glass-panel mt-5 overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th scope="col" className="px-5 py-3.5">
                    {t('sources.apis.colApi')}
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    {t('sources.apis.colPurpose')}
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    {t('sources.apis.colScope')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {BROWSER_APIS.map((apiKey) => (
                  <tr key={apiKey} className="hover:bg-[var(--bg-canvas-elevated)]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-medium text-[var(--accent-cyan)]">
                      {t(`sources.apis.items.${apiKey}.name`)}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                      {t(`sources.apis.items.${apiKey}.purpose`)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-[var(--accent-green)]">
                      {t(`sources.apis.items.${apiKey}.scope`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Источники фактов и стандарты */}
      <div className="mt-12">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[var(--accent-green)]" aria-hidden="true" />
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('sources.references.heading')}
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FACT_SOURCES.map(({ key, url }) => (
            <article
              key={key}
              className="glass-panel flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {t(`sources.references.items.${key}.title`)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {t(`sources.references.items.${key}.body`)}
                </p>
              </div>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
              >
                <span>{t('sources.references.openSource')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </div>

      {/* Локальные фоновые текстуры, шумы и лицензии (без внешних запросов) */}
      <div className="mt-12">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[var(--accent-cyan)]" aria-hidden="true" />
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('sources.visualAssets.heading')}
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {t('sources.visualAssets.subtitle')}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <article className="glass-panel rounded-2xl p-5">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {t('sources.visualAssets.svgNoiseTitle')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('sources.visualAssets.svgNoiseBody')}
            </p>
            <p className="mt-3 font-mono text-xs text-[var(--accent-green)]">
              {t('sources.visualAssets.svgNoiseLicense')}
            </p>
          </article>

          <article className="glass-panel rounded-2xl p-5">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {t('sources.visualAssets.proceduralCanvasTitle')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('sources.visualAssets.proceduralCanvasBody')}
            </p>
            <p className="mt-3 font-mono text-xs text-[var(--accent-green)]">
              {t('sources.visualAssets.proceduralCanvasLicense')}
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
