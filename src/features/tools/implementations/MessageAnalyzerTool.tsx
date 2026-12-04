import { useId, useMemo, useState } from 'react';
import { HudPanel } from '@/components/ui';
import {
  VerdictBanner,
  cardClass,
  inputClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import { analyzeMessage, type MessageFlagId } from '@/utils/messageAnalyzer';

type Tx = (ru: string, en: string) => string;

function flagText(id: MessageFlagId, tx: Tx): { title: string; body: string } {
  const map: Record<MessageFlagId, { title: string; body: string }> = {
    smsCode: {
      title: tx('Просят код из SMS', 'Asks for an SMS code'),
      body: tx(
        'Код из SMS — это ваша подпись под переводом, кредитом или входом в аккаунт. Его не спрашивают ни банк, ни полиция, ни «поликлиника».',
        'An SMS code is your signature for a transfer, loan or login. No bank, police or clinic ever asks for it.',
      ),
    },
    cardData: {
      title: tx('Просят данные карты', 'Asks for card details'),
      body: tx(
        'CVV, срок действия и PIN-код никогда не нужны для «отмены операции» или «получения выплаты».',
        'CVV, expiry and PIN are never needed to “cancel a transaction” or “receive a payout”.',
      ),
    },
    safeAccount: {
      title: tx('«Безопасный счёт»', '“Safe account”'),
      body: tx(
        'Такого не существует. Любая просьба перевести деньги «для сохранности» — мошенничество.',
        'There is no such thing. Any request to move money “for safety” is fraud.',
      ),
    },
    remoteAccess: {
      title: tx(
        'Просят установить приложение или показать экран',
        'Asks you to install an app or share your screen',
      ),
      body: tx(
        'AnyDesk, RustDesk, файлы .apk и демонстрация экрана дают мошеннику полный доступ к телефону и банку.',
        'AnyDesk, RustDesk, .apk files and screen sharing give the scammer full access to your phone and bank.',
      ),
    },
    loanOnYourName: {
      title: tx('«На вас оформляют кредит»', '“Someone is taking a loan in your name”'),
      body: tx(
        'Классический предлог для «встречного кредита». Проверьте сами в приложении банка и поставьте самозапрет на кредиты в eGov.',
        'A classic pretext for a “counter-loan”. Check your bank app yourself and set a loan ban in eGov.',
      ),
    },
    dropperJob: {
      title: tx(
        'Предлагают «подработку» с вашей картой',
        'Offers a “side job” using your card',
      ),
      body: tx(
        'Это вербовка в дропперы. В Казахстане с 16.09.2025 за передачу карты или счёта третьим лицам грозит уголовная ответственность (ст. 232-1 УК РК, до 7 лет).',
        'This is money-mule recruitment. Since 16.09.2025 Kazakhstan criminalises handing over a card or account (Criminal Code art. 232-1, up to 7 years).',
      ),
    },
    relativeInTrouble: {
      title: tx(
        '«Родственник в беде» или «новый номер»',
        '“Relative in trouble” or “new number”',
      ),
      body: tx(
        'Голос и видео сейчас подделывают с помощью ИИ. Положите трубку и перезвоните близкому на старый номер.',
        'Voices and videos can be faked with AI. Hang up and call your relative on their old number.',
      ),
    },
    authority: {
      title: tx(
        'Ссылаются на «службу безопасности», полицию или госорган',
        'Claims to be security service, police or a state body',
      ),
      body: tx(
        'Сотрудники не проводят следственные действия по телефону и не просят переводов. Перезвоните по официальному номеру сами.',
        'Officials never investigate by phone or ask for transfers. Call the official number yourself.',
      ),
    },
    digitalSignature: {
      title: tx(
        'Речь об ЭЦП, биометрии или «обновлении данных»',
        'Mentions digital signature, biometrics or “data update”',
      ),
      body: tx(
        'Обновить ЭЦП или данные «по звонку» нельзя. С вашей ЭЦП и кодом из SMS можно оформить кредит и SIM-карту.',
        'You cannot update a digital signature “over the phone”. With it and an SMS code, loans and SIM cards can be issued in your name.',
      ),
    },
    secrecy: {
      title: tx('Просят никому не рассказывать', 'Asks you to keep it secret'),
      body: tx(
        'Изоляция от близких — главный приём давления. Обязательно посоветуйтесь с кем-то, прежде чем что-то делать.',
        'Isolating you from family is the key pressure tactic. Always talk to someone before acting.',
      ),
    },
    investment: {
      title: tx('Обещают доход или «инвестиции»', 'Promises income or “investments”'),
      body: tx(
        'Гарантированная доходность и проценты в день — признак лжеинвестиций. Видео с известными людьми могут быть дипфейком.',
        'Guaranteed returns and daily percentages signal investment fraud. Videos of famous people may be deepfakes.',
      ),
    },
    prize: {
      title: tx('Выигрыш, подарок или «выплата»', 'Prize, gift or “payout”'),
      body: tx(
        'Если для получения денег нужно что-то оплатить или ввести данные карты — это ловушка.',
        'If you must pay or enter card data to receive money, it is a trap.',
      ),
    },
    urgency: {
      title: tx('Давят срочностью', 'Pressure through urgency'),
      body: tx(
        '«Срочно», «через 10 минут заблокируем» — чтобы вы не успели подумать. Настоящий банк подождёт.',
        '“Urgent”, “blocked in 10 minutes” — so you do not have time to think. A real bank can wait.',
      ),
    },
    moneyTransfer: {
      title: tx('Просят перевести деньги', 'Asks you to transfer money'),
      body: tx(
        'Проверьте просьбу через другой канал связи, прежде чем переводить.',
        'Verify the request through another channel before sending anything.',
      ),
    },
    delivery: {
      title: tx('Тема доставки или посылки', 'Delivery or parcel topic'),
      body: tx(
        'Фальшивые уведомления о «пропущенной доставке» ведут на поддельные сайты почты и курьеров.',
        'Fake “missed delivery” notices lead to fake postal and courier sites.',
      ),
    },
    link: {
      title: tx('В сообщении есть ссылка', 'The message contains a link'),
      body: tx(
        'Не переходите по ссылкам из неожиданных сообщений — откройте нужный сервис вручную.',
        'Do not follow links in unexpected messages — open the service yourself.',
      ),
    },
    riskyLink: {
      title: tx('Ссылка выглядит подозрительно', 'The link looks suspicious'),
      body: tx(
        'Адрес похож на подделку. Подробности — в инструменте «Проверка ссылок».',
        'The address looks fake. See the “Link checker” tool for details.',
      ),
    },
  };
  return map[id];
}

const SAMPLE_RU =
  'Здравствуйте! Вас беспокоит служба безопасности Kaspi. На ваше имя пытаются оформить кредит. Чтобы отменить заявку, срочно продиктуйте код из SMS и никому не сообщайте о звонке.';

export function MessageAnalyzerTool() {
  const { tx } = useLocalText();
  const inputId = useId();
  const [text, setText] = useState('');
  const analysis = useMemo(() => analyzeMessage(text), [text]);

  const verdict =
    analysis.level === 'danger'
      ? {
          tone: 'danger' as const,
          title: tx('Очень похоже на мошенничество', 'Very likely a scam'),
          body: tx(
            'Не отвечайте, не переходите по ссылкам и ничего не переводите. Позвоните в банк или близкому человеку по известному вам номеру.',
            'Do not reply, click links or send money. Call your bank or relative on a number you already know.',
          ),
        }
      : analysis.level === 'caution'
        ? {
            tone: 'caution' as const,
            title: tx('Есть тревожные признаки', 'Warning signs found'),
            body: tx(
              'Проверьте информацию через официальный канал, прежде чем что-то делать.',
              'Verify through an official channel before doing anything.',
            ),
          }
        : {
            tone: 'safe' as const,
            title: tx(
              'Типичных признаков мошенничества не найдено',
              'No typical scam signs found',
            ),
            body: tx(
              'Это не гарантия. Если вас торопят или просят деньги — остановитесь и перепроверьте.',
              'Not a guarantee. If you are rushed or asked for money, stop and double-check.',
            ),
          };

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <label htmlFor={inputId} className={labelClass}>
              {tx(
                'Вставьте текст SMS, сообщения или пересказ звонка',
                'Paste the SMS, message or a summary of the call',
              )}
            </label>
            <button
              type="button"
              onClick={() => setText(SAMPLE_RU)}
              className="cursor-pointer text-xs font-semibold text-[var(--accent-cyan)] underline underline-offset-2"
            >
              {tx('Подставить пример', 'Use an example')}
            </button>
          </div>
          <textarea
            id={inputId}
            rows={6}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={tx(
              'Например: «Мама, я попал в беду, срочно переведи…»',
              'E.g. “Mum, I am in trouble, send money now…”',
            )}
            className={`${inputClass} mt-2 resize-y`}
          />
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {tx(
              'Текст анализируется только в вашем браузере и нигде не сохраняется.',
              'The text is analysed only in your browser and never stored.',
            )}
          </p>
        </div>

        {analysis.level !== 'empty' ? (
          <div className="space-y-4">
            <VerdictBanner
              tone={verdict.tone}
              title={`${verdict.title} · ${analysis.score}/100`}
            >
              {verdict.body}
            </VerdictBanner>

            {analysis.flags.length > 0 ? (
              <ul className="grid gap-2 md:grid-cols-2">
                {analysis.flags.map((flag) => {
                  const info = flagText(flag.id, tx);
                  return (
                    <li key={flag.id} className={cardClass}>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {info.title}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {tx('Фрагмент:', 'Fragment:')}{' '}
                        <mark className="rounded bg-[var(--accent-amber-soft)] px-1 text-[var(--text-primary)]">
                          {flag.match}
                        </mark>
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {info.body}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx(
              'Если уже ответили или перевели деньги',
              'If you already replied or sent money',
            )}
          </p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4">
            <li>
              {tx(
                'Сразу заблокируйте карту в приложении или по короткому номеру банка (Kaspi — 9999, Halyk — 9595, Forte — 7575, BCC — 505).',
                'Block your card in the app or via the bank short number (Kaspi 9999, Halyk 9595, Forte 7575, BCC 505).',
              )}
            </li>
            <li>
              {tx(
                'Сообщите в банк о мошенническом переводе — через Антифрод-центр банк может остановить деньги на счёте получателя.',
                'Report the fraudulent transfer to your bank — via the Antifraud Centre the recipient account can be frozen.',
              )}
            </li>
            <li>
              {tx(
                'Подайте заявление в полицию: 102 или qamqor.gov.kz. Единый номер помощи — 116.',
                'File a police report: 102 or qamqor.gov.kz. Unified helpline: 116.',
              )}
            </li>
            <li>
              {tx(
                'Откройте мастер «Меня взломали» — там пошаговый план.',
                'Open the “I got hacked” wizard for a step-by-step plan.',
              )}
            </li>
          </ol>
        </div>
      </div>
    </HudPanel>
  );
}
