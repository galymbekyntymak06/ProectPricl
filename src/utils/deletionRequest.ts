/**
 * Конструктор обращения к компании об удалении персональных данных, доступе к ним
 * или отзыве согласия. Текст собирается локально; ничего не отправляется автоматически.
 */

export type DeletionJurisdiction = 'kz' | 'ru' | 'eu';
export type DeletionRequestType = 'delete' | 'access' | 'withdraw';

export interface DeletionRequestInput {
  jurisdiction: DeletionJurisdiction;
  requestType: DeletionRequestType;
  fullName: string;
  contact: string;
  organization: string;
  accountInfo: string;
  details: string;
  /** Дата в формате ДД.ММ.ГГГГ (подставляется вызывающей стороной) */
  date: string;
}

export interface DeletionRequestLetter {
  subject: string;
  body: string;
}

const KZ_LAW =
  'Закона Республики Казахстан от 21 мая 2013 года № 94-V «О персональных данных и их защите»';
const RU_LAW = 'Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных»';

function valueOr(value: string, placeholder: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : placeholder;
}

function buildRussianLetter(input: DeletionRequestInput): DeletionRequestLetter {
  const name = valueOr(input.fullName, '[ФИО]');
  const contact = valueOr(input.contact, '[e-mail или телефон для ответа]');
  const org = valueOr(input.organization, '[название организации]');
  const account = input.accountInfo.trim();
  const law = input.jurisdiction === 'kz' ? KZ_LAW : RU_LAW;

  const identity = account
    ? `Для идентификации: данные учётной записи / номер телефона / e-mail, которые использовались в вашем сервисе: ${account}.`
    : 'Для идентификации готов(а) сообщить данные учётной записи, которые использовались в вашем сервисе.';

  let subject: string;
  let request: string;

  if (input.requestType === 'delete') {
    subject = 'Требование об уничтожении персональных данных';
    request =
      input.jurisdiction === 'kz'
        ? `На основании статьи 24 ${law} прошу:\n` +
          '1) прекратить сбор и обработку моих персональных данных;\n' +
          '2) уничтожить мои персональные данные, сбор и обработка которых не требуются по закону, в том числе переданные третьим лицам по вашему поручению;\n' +
          '3) письменно сообщить мне о результатах рассмотрения требования.'
        : `На основании статей 9, 14 и 21 ${law} прошу:\n` +
          '1) прекратить обработку моих персональных данных;\n' +
          '2) уничтожить мои персональные данные, если их обработка не требуется по закону, и обеспечить их уничтожение третьими лицами, которым они были переданы;\n' +
          '3) уведомить меня об уничтожении данных.';
  } else if (input.requestType === 'access') {
    subject = 'Запрос сведений об обработке персональных данных';
    request =
      input.jurisdiction === 'kz'
        ? `На основании подпункта 1) пункта 1 статьи 24 ${law} прошу сообщить:\n` +
          '1) подтверждение факта, цели, источников и способов сбора и обработки моих персональных данных;\n' +
          '2) перечень моих персональных данных, которые у вас имеются;\n' +
          '3) сроки обработки и хранения этих данных;\n' +
          '4) каким третьим лицам данные передавались.'
        : `На основании статьи 14 ${law} прошу предоставить:\n` +
          '1) подтверждение факта обработки моих персональных данных, правовые основания и цели обработки;\n' +
          '2) перечень обрабатываемых данных и источник их получения;\n' +
          '3) сроки обработки и хранения;\n' +
          '4) сведения о лицах, которым данные раскрывались или могут быть раскрыты.';
  } else {
    subject = 'Отзыв согласия на обработку персональных данных';
    request =
      input.jurisdiction === 'kz'
        ? `В соответствии со статьями 8 и 24 ${law} отзываю ранее данное согласие на сбор и обработку моих персональных данных, в том числе для рекламных и маркетинговых рассылок и звонков, и прошу прекратить их обработку, если она не требуется по закону.`
        : `В соответствии с частью 2 статьи 9 ${law} отзываю согласие на обработку моих персональных данных, в том числе в рекламных и маркетинговых целях, и прошу прекратить их обработку и уничтожить данные, если иное не предусмотрено законом.`;
  }

  const deadline =
    input.jurisdiction === 'ru'
      ? 'Прошу направить ответ в течение десяти рабочих дней с даты получения обращения (статья 20 Федерального закона № 152-ФЗ).'
      : 'Прошу направить ответ в установленный законодательством срок.';

  const details = input.details.trim()
    ? `\nДополнительно: ${input.details.trim()}\n`
    : '';

  const body =
    `Кому: ${org}\n` +
    `От: ${name}\n` +
    `Контакт для ответа: ${contact}\n\n` +
    `${subject.toUpperCase()}\n\n` +
    `Я, ${name}, являюсь субъектом персональных данных, которые обрабатывает ${org}.\n` +
    `${identity}\n\n` +
    `${request}\n` +
    details +
    `\n${deadline}\n` +
    `Ответ прошу направить по адресу: ${contact}.\n\n` +
    `Дата: ${input.date}\n` +
    `Подпись: ______________ / ${name}`;

  return { subject, body };
}

function buildEnglishLetter(input: DeletionRequestInput): DeletionRequestLetter {
  const name = valueOr(input.fullName, '[Full name]');
  const contact = valueOr(input.contact, '[e-mail or phone for the reply]');
  const org = valueOr(input.organization, '[Company name]');
  const account = input.accountInfo.trim();

  let subject: string;
  let request: string;
  if (input.requestType === 'delete') {
    subject = 'Request for erasure of personal data (Article 17 GDPR)';
    request =
      'Under Article 17 of the General Data Protection Regulation (GDPR), I request that you erase all personal data you hold about me without undue delay, and inform any recipients to whom the data was disclosed (Article 19 GDPR).';
  } else if (input.requestType === 'access') {
    subject = 'Subject access request (Article 15 GDPR)';
    request =
      'Under Article 15 GDPR, please confirm whether you process my personal data and provide a copy of that data, together with the purposes of processing, the categories of data, the recipients, the retention period and the source of the data.';
  } else {
    subject = 'Withdrawal of consent (Article 7(3) GDPR)';
    request =
      'Under Article 7(3) GDPR, I withdraw any consent I have given for the processing of my personal data, including for marketing purposes, and object to direct marketing under Article 21(2) GDPR.';
  }

  const identity = account
    ? `To identify me, here are the account details I used with your service: ${account}.`
    : 'I can provide the account details I used with your service to help you identify me.';
  const details = input.details.trim()
    ? `\nAdditional information: ${input.details.trim()}\n`
    : '';

  const body =
    `To: ${org}\n` +
    `From: ${name}\n` +
    `Reply to: ${contact}\n\n` +
    `${subject}\n\n` +
    `Dear Data Protection Officer,\n\n` +
    `${request}\n\n` +
    `${identity}\n` +
    details +
    `\nPlease respond within one month of receipt, as required by Article 12(3) GDPR.\n\n` +
    `Date: ${input.date}\n` +
    `${name}`;

  return { subject, body };
}

export function buildDeletionRequest(input: DeletionRequestInput): DeletionRequestLetter {
  return input.jurisdiction === 'eu'
    ? buildEnglishLetter(input)
    : buildRussianLetter(input);
}
