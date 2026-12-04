import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  ListChecks,
  Phone,
  Scale,
  ShieldCheck,
  Siren,
} from 'lucide-react';
import { CyberButton, HudPanel } from '@/components/ui';
import { RussianOnlyNote } from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import {
  KZ_BANK_HOTLINES,
  KZ_DATA_RIGHTS,
  KZ_EMERGENCY_CONTACTS,
  KZ_ESSENTIALS,
  KZ_SCHEMES,
  KZ_SOURCES,
  KZ_VICTIM_STEPS,
} from '@/data/kzPractices';

function SectionHeading({
  icon,
  children,
  id,
}: {
  icon: ReactNode;
  children: ReactNode;
  id: string;
}) {
  return (
    <h2
      id={id}
      className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
    >
      <span className="text-[var(--accent-cyan)]">{icon}</span>
      {children}
    </h2>
  );
}

/**
 * Страница /kz: практическая цифровая безопасность для жителей Казахстана —
 * экстренные контакты, сервисы eGov, актуальные схемы мошенничества и права на персональные данные.
 */
export function KazakhstanPage() {
  const { tx } = useLocalText();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="max-w-3xl space-y-3">
        <p className="text-sm font-medium text-[var(--accent-green)]">
          {tx('Актуально на декабрь 2026 года', 'Up to date as of December 2026')}
        </p>
        <h1
          className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {tx(
            'Цифровая безопасность в Казахстане: что делать на практике',
            'Digital safety in Kazakhstan: what to actually do',
          )}
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          {tx(
            'Куда звонить, если обманули; какие сервисы eGov закрывают самые дорогие риски; как распознать схемы, о которых в 2025–2026 годах предупреждали МВД и Национальный банк.',
            'Who to call if you were scammed, which eGov services close the costliest risks, and how to spot the schemes police and the National Bank warned about in 2025–2026.',
          )}
        </p>
        <RussianOnlyNote />
        <nav
          className="flex flex-wrap gap-2 pt-2"
          aria-label={tx('Разделы страницы', 'Page sections')}
        >
          {[
            ['#kz-emergency', tx('Если обманули', 'If scammed')],
            ['#kz-essentials', tx('6 дел на 30 минут', '6 tasks, 30 minutes')],
            ['#kz-schemes', tx('Схемы', 'Schemes')],
            ['#kz-rights', tx('Права на данные', 'Data rights')],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]"
            >
              {label}
            </a>
          ))}
        </nav>
      </div>

      <div className="mt-10 space-y-12">
        <section aria-labelledby="kz-emergency" className="space-y-5">
          <SectionHeading
            id="kz-emergency"
            icon={<Siren className="h-6 w-6" aria-hidden="true" />}
          >
            Если вас обманули — действуйте сразу
          </SectionHeading>
          <div className="grid gap-4 lg:grid-cols-2">
            <HudPanel accent="red" padding="md">
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {KZ_VICTIM_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <div className="mt-4">
                <CyberButton to="/tools/hacked-wizard" size="sm">
                  Пошаговый мастер «Меня взломали»
                </CyberButton>
              </div>
            </HudPanel>
            <div className="space-y-3">
              <ul className="grid gap-3 sm:grid-cols-2">
                {KZ_EMERGENCY_CONTACTS.map((contact) => (
                  <li
                    key={contact.number}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4"
                  >
                    <a
                      href={`tel:${contact.number}`}
                      className="flex items-center gap-2 text-2xl font-bold text-[var(--accent-red)]"
                    >
                      <Phone className="h-5 w-5" aria-hidden="true" />
                      {contact.number}
                    </a>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      {contact.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {contact.description}
                    </p>
                  </li>
                ))}
              </ul>
              <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
                <summary className="cursor-pointer text-sm font-semibold text-[var(--text-primary)]">
                  Короткие номера банков для блокировки карты
                </summary>
                <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
                  {KZ_BANK_HOTLINES.map((item) => (
                    <li
                      key={item.bank}
                      className="flex justify-between gap-2 text-[var(--text-secondary)]"
                    >
                      <span>{item.bank}</span>
                      <a
                        href={`tel:${item.number}`}
                        className="font-mono font-semibold text-[var(--text-primary)]"
                      >
                        {item.number}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-[var(--text-muted)]">
                  Источник: gov.kz, раздел «Как защититься от мошенников». Номер своего
                  банка всегда указан на обороте карты.
                </p>
              </details>
            </div>
          </div>
        </section>

        <section aria-labelledby="kz-essentials" className="space-y-5">
          <SectionHeading
            id="kz-essentials"
            icon={<ListChecks className="h-6 w-6" aria-hidden="true" />}
          >
            6 дел на 30 минут, которые закрывают главные риски
          </SectionHeading>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {KZ_ESSENTIALS.map((item, index) => (
              <li key={item.id}>
                <HudPanel padding="md" className="h-full">
                  <p className="text-xs font-bold text-[var(--accent-cyan)]">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.body}
                  </p>
                  {item.link ? (
                    item.link.internal ? (
                      <Link
                        to={item.link.href}
                        className="mt-3 inline-block text-xs font-semibold text-[var(--accent-cyan)] underline underline-offset-2"
                      >
                        {item.link.label}
                      </Link>
                    ) : (
                      <a
                        href={item.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-cyan)] underline underline-offset-2"
                      >
                        {item.link.label}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )
                  ) : null}
                </HudPanel>
              </li>
            ))}
          </ul>
          <p className="text-sm text-[var(--text-secondary)]">
            Самозапрет на кредиты и проверка SIM-карт добавлены в{' '}
            <Link
              to="/quest#privacy-checklist-section"
              className="font-semibold text-[var(--accent-cyan)] underline"
            >
              чек-лист защиты
            </Link>{' '}
            и учитываются в индексе приватности.
          </p>
        </section>

        <section aria-labelledby="kz-schemes" className="space-y-5">
          <SectionHeading
            id="kz-schemes"
            icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
          >
            Схемы мошенничества, которые работают сейчас
          </SectionHeading>
          <ul className="grid gap-4 lg:grid-cols-2">
            {KZ_SCHEMES.map((scheme) => (
              <li key={scheme.id}>
                <HudPanel padding="md" className="h-full">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {scheme.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {scheme.how}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Признаки">
                    {scheme.redFlags.map((flag) => (
                      <li
                        key={flag}
                        className="rounded-md border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] px-2 py-1 text-xs text-[var(--accent-amber)]"
                      >
                        {flag}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-start gap-2 text-sm text-[var(--text-primary)]">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-green)]"
                      aria-hidden="true"
                    />
                    <span>{scheme.action}</span>
                  </p>
                </HudPanel>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <CyberButton to="/tools/message-analyzer" variant="secondary" size="sm">
              Проверить подозрительное сообщение
            </CyberButton>
            <CyberButton to="/tools/phishing-link" variant="secondary" size="sm">
              Проверить ссылку
            </CyberButton>
            <CyberButton to="/quest#privacy-quest-section" variant="ghost" size="sm">
              Потренироваться в квесте
            </CyberButton>
          </div>
        </section>

        <section aria-labelledby="kz-rights" className="space-y-5">
          <SectionHeading
            id="kz-rights"
            icon={<Scale className="h-6 w-6" aria-hidden="true" />}
          >
            Ваши права на персональные данные
          </SectionHeading>
          <ul className="grid gap-4 md:grid-cols-2">
            {KZ_DATA_RIGHTS.map((right) => (
              <li
                key={right.title}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4"
              >
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {right.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {right.body}
                </p>
              </li>
            ))}
          </ul>
          <CyberButton to="/tools/deletion-request" size="sm">
            Составить требование об удалении данных
          </CyberButton>
        </section>

        <section aria-labelledby="kz-sources" className="space-y-3">
          <h2 id="kz-sources" className="text-base font-bold text-[var(--text-primary)]">
            Источники
          </h2>
          <ul className="space-y-1.5 text-sm">
            {KZ_SOURCES.map((source) => (
              <li key={source.href}>
                <a
                  href={source.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-cyan)] underline underline-offset-2"
                >
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[var(--text-muted)]">
            Материал носит справочный характер и не является юридической консультацией.
            Номера и сервисы могут меняться — сверяйтесь с официальными сайтами.
          </p>
        </section>
      </div>
    </section>
  );
}
