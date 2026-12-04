import { analyzeLink, type LinkAnalysis } from '@/utils/phishingLink';

/**
 * Локальный анализ текста сообщения (SMS, WhatsApp, Telegram, письмо) на признаки
 * социальной инженерии. Правила основаны на типичных схемах, о которых предупреждают
 * МВД РК, Национальный банк и антифрод-центр. Текст не покидает браузер.
 */

export type MessageFlagId =
  | 'smsCode'
  | 'cardData'
  | 'safeAccount'
  | 'remoteAccess'
  | 'loanOnYourName'
  | 'dropperJob'
  | 'relativeInTrouble'
  | 'authority'
  | 'digitalSignature'
  | 'secrecy'
  | 'investment'
  | 'prize'
  | 'urgency'
  | 'moneyTransfer'
  | 'delivery'
  | 'link'
  | 'riskyLink';

export type MessageRiskLevel = 'empty' | 'low' | 'caution' | 'danger';

export interface MessageFlag {
  id: MessageFlagId;
  points: number;
  /** Фрагмент текста, на который сработало правило */
  match: string;
}

export interface MessageAnalysis {
  level: MessageRiskLevel;
  score: number;
  flags: MessageFlag[];
  links: LinkAnalysis[];
}

interface Rule {
  id: MessageFlagId;
  points: number;
  pattern: RegExp;
}

const RULES: readonly Rule[] = [
  {
    id: 'smsCode',
    points: 45,
    pattern:
      /(код[а-я]*\s+(из|с|в)\s+(смс|sms|сообщени))|(продиктуй(те)?|назови(те)?|сообщи(те)?|скажи(те)?|отправь(те)?)\s+(мне\s+)?(код|цифры)|смс[- ]?код|sms[- ]?code|verification code|one[- ]time code|кодты|код подтверждения/i,
  },
  {
    id: 'cardData',
    points: 45,
    pattern:
      /\b(cvv|cvc|cvv2)\b|срок действия карты|три цифры на обороте|пин[- ]?код|pin[- ]?code|данные (вашей )?карты/i,
  },
  {
    id: 'safeAccount',
    points: 50,
    pattern:
      /(безопасн|резервн|защищ[её]нн|специальн)[а-я]*\s+(сч[её]т|карт)|safe account|перевед[а-я]*.{0,40}(сохран|защит|обезопас)/i,
  },
  {
    id: 'remoteAccess',
    points: 50,
    pattern:
      /anydesk|rustdesk|teamviewer|ammyy|aweray|удал[её]нн[а-я]*\s+доступ|демонстраци[яю]\s+экрана|screen ?shar|\.apk\b|(установи|скача|загрузи)[а-я]*\s+(это\s+|наше\s+|специальн[а-я]*\s+)?(приложени|программ)/i,
  },
  {
    id: 'loanOnYourName',
    points: 40,
    pattern:
      /(на\s+(вас|ваше имя|тебя)\s+(оформ|пыта|подал)[а-я]*\s+(кредит|займ|заявк))|(отмен[а-я]*\s+(заявк[а-я]*\s+на\s+)?(кредит|займ))|встречн[а-я]*\s+(кредит|заявк)/i,
  },
  {
    id: 'dropperJob',
    points: 45,
    pattern:
      /подработк|л[её]гк[а-я]*\s+заработ|(сда(ть|й|йте)|аренд[а-я]*|прода(ть|й|йте))\s+(свою\s+|вашу\s+)?(карт|сч[её]т|kaspi)|принима(ть|йте)\s+переводы|получа(ть|йте)\s+переводы|за процент от перевод/i,
  },
  {
    id: 'relativeInTrouble',
    points: 35,
    pattern:
      /((мам|пап|бабул|бабушк|дедушк|сын|доч|апа|әке|ана)[а-яә]*[,!\s].{0,60}(беда|бед[уеы]|авари|полици|задержал|больниц|срочно нужн|попал))|я попал[а-я]?\s+в\s+беду|(это\s+)?мой новый номер|не могу (сейчас\s+)?говорить/i,
  },
  {
    id: 'authority',
    points: 20,
    pattern:
      /служб[аыу]\s+безопасности|полици|прокуратур|(^|[^а-яё])кнб([^а-яё]|$)|следовател|финансов[а-я]*\s+мониторинг|(^|[^а-яё])афм([^а-яё]|$)|нацбанк|национальн[а-я]*\s+банк|антифрод|(^|[^а-яё])цон([^а-яё]|$)|налогов[а-я]*\s+(служб|комитет|орган)|investigator|security department/i,
  },
  {
    id: 'digitalSignature',
    points: 25,
    pattern:
      /эцп|цифров[а-я]*\s+подпис|биометри|обнов[а-я]*\s+(данн|эцп|паспорт|удостовер)|egov[- ]?(код|пароль)/i,
  },
  {
    id: 'secrecy',
    points: 25,
    pattern:
      /никому\s+не\s+(говори|сообща|рассказыва|показыва)|не\s+рассказыва[а-я]*\s+(родн|близк|сотрудник)|держ[а-я]*\s+в\s+тайне|тайна следствия|don'?t tell (anyone|your)/i,
  },
  {
    id: 'investment',
    points: 25,
    pattern:
      /инвестиц|инвестир|пассивн[а-я]*\s+доход|гарантированн[а-я]*\s+(доход|прибыл)|доход\s+(от\s+)?\d+\s*%|\d+\s*%\s+(в|за)\s+(день|недел|месяц)|криптовалют|трейдинг|guaranteed (profit|return)/i,
  },
  {
    id: 'prize',
    points: 20,
    pattern:
      /вы\s+выиграли|выигрыш|розыгрыш|приз([^а-яё]|$)|ваш\s+подарок|компенсаци|государственн[а-я]*\s+выплат|положена\s+выплат|ұтыс|you (have )?won|prize|giveaway/i,
  },
  {
    id: 'urgency',
    points: 15,
    pattern:
      /срочно|немедленно|в течение\s+\d+\s*(минут|час|мин)|только сегодня|последн[а-я]*\s+(шанс|предупрежд)|иначе[^.]{0,40}(заблокир|спишут|аннулир|закро)|будет заблокирован|жедел|urgent|immediately|within \d+ (minutes|hours)/i,
  },
  {
    id: 'moneyTransfer',
    points: 15,
    pattern:
      /перевед(и|ите)|перевести|скин(ь|ьте)|займи(те)?|одолжи(те)?|оплат(и|ите)\s+(доставк|пошлин|комисси)|на\s+карту\s+\d|send (me )?money|wire transfer/i,
  },
  {
    id: 'delivery',
    points: 10,
    pattern: /посылк|доставк|курьер|трек[- ]?номер|казпочт|kazpost|parcel|delivery/i,
  },
];

const URL_PATTERN =
  /(https?:\/\/[^\s<>"']+)|(\bwww\.[^\s<>"']+)|(\b[a-z0-9][a-z0-9-]{1,62}(\.[a-z0-9-]{2,63})*\.(kz|com|ru|net|org|xyz|top|site|online|click|link|me|info|shop|live|icu|io|cc|ly)\b(\/[^\s<>"']*)?)/gi;

export function extractUrls(text: string): string[] {
  const matches = text.match(URL_PATTERN) ?? [];
  return Array.from(new Set(matches.map((m) => m.replace(/[),.;!?»"]+$/, '')))).slice(
    0,
    10,
  );
}

function computeLevel(score: number): MessageRiskLevel {
  if (score >= 50) return 'danger';
  if (score >= 20) return 'caution';
  return 'low';
}

export function analyzeMessage(text: string): MessageAnalysis {
  const trimmed = text.trim();
  if (!trimmed) {
    return { level: 'empty', score: 0, flags: [], links: [] };
  }

  const flags: MessageFlag[] = [];
  for (const rule of RULES) {
    const match = trimmed.match(rule.pattern);
    if (match) {
      flags.push({
        id: rule.id,
        points: rule.points,
        match: match[0].trim().slice(0, 80),
      });
    }
  }

  const urls = extractUrls(trimmed);
  const links = urls.map((url) => analyzeLink(url));
  if (urls.length > 0) {
    flags.push({ id: 'link', points: 10, match: urls[0] });
    const risky = links.find(
      (item) => item.level === 'danger' || item.level === 'caution',
    );
    if (risky) {
      flags.push({
        id: 'riskyLink',
        points: risky.level === 'danger' ? 35 : 20,
        match: risky.input,
      });
    }
  }

  const score = Math.min(
    100,
    flags.reduce((sum, flag) => sum + flag.points, 0),
  );

  return { level: computeLevel(score), score, flags, links };
}
