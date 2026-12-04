/**
 * Эвристическая проверка ссылки на признаки фишинга. Работает локально, без запросов в сеть,
 * поэтому не может гарантировать безопасность сайта — только подсветить типичные уловки.
 */

export type LinkRiskLevel = 'invalid' | 'low' | 'caution' | 'danger';

export type LinkFindingId =
  | 'dangerousScheme'
  | 'noHttps'
  | 'ipHost'
  | 'punycode'
  | 'mixedScripts'
  | 'atSign'
  | 'shortener'
  | 'brandImpersonation'
  | 'brandInPath'
  | 'lookalike'
  | 'suspiciousTld'
  | 'manySubdomains'
  | 'manyHyphens'
  | 'sensitiveWords'
  | 'customPort'
  | 'longUrl'
  | 'officialDomain';

export interface LinkFinding {
  id: LinkFindingId;
  points: number;
  /** Дополнительный контекст: бренд, похожий домен и т.п. */
  detail?: string;
}

export interface LinkAnalysis {
  input: string;
  level: LinkRiskLevel;
  score: number;
  hostname?: string;
  registrableDomain?: string;
  schemeAssumed: boolean;
  findings: LinkFinding[];
}

/** Официальные домены популярных в Казахстане сервисов (для сравнения с подделками) */
export const OFFICIAL_DOMAINS: Readonly<Record<string, readonly string[]>> = {
  kaspi: ['kaspi.kz'],
  halyk: ['halykbank.kz', 'homebank.kz'],
  homebank: ['homebank.kz'],
  egov: ['egov.kz', 'gov.kz'],
  bcc: ['bcc.kz'],
  forte: ['forte.kz'],
  kazpost: ['kazpost.kz', 'post.kz'],
  telegram: ['telegram.org', 't.me'],
  whatsapp: ['whatsapp.com', 'wa.me'],
  instagram: ['instagram.com'],
  olx: ['olx.kz'],
  antifraud: ['antifraud.kz'],
};

const ALL_OFFICIAL = Array.from(new Set(Object.values(OFFICIAL_DOMAINS).flat()));

const SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  'cutt.ly',
  't.ly',
  'is.gd',
  'rb.gy',
  'clck.ru',
  'goo.su',
  'vk.cc',
  'u.to',
  'qps.ru',
  'ow.ly',
  'shorturl.at',
  'tiny.cc',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'online',
  'site',
  'shop',
  'live',
  'icu',
  'buzz',
  'rest',
  'monster',
  'cfd',
  'sbs',
  'lol',
  'zip',
  'mov',
  'quest',
  'cyou',
]);

/** Национальные кириллические домены (.қаз, .рф) — пуникод в них ожидаем */
const IDN_TLDS = new Set(['xn--80ao21a', 'xn--p1ai']);

const MULTI_PART_SUFFIXES = new Set([
  'com.kz',
  'org.kz',
  'edu.kz',
  'net.kz',
  'gov.kz',
  'co.uk',
  'com.ru',
  'com.ua',
  'com.tr',
  'com.br',
  'com.au',
  'co.jp',
]);

const SENSITIVE_WORDS = [
  'login',
  'signin',
  'verify',
  'secure',
  'update',
  'account',
  'bonus',
  'prize',
  'gift',
  'kompensac',
  'vyplat',
  'viplat',
  'otp',
  'password',
  'confirm',
  'unblock',
  'delivery',
];

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(prev[j] + 1, current[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = current;
  }
  return prev[b.length];
}

export function getRegistrableDomain(hostname: string): string {
  const labels = hostname.toLowerCase().replace(/\.$/, '').split('.');
  if (labels.length <= 2) {
    return labels.join('.');
  }
  const lastTwo = labels.slice(-2).join('.');
  // gov.kz сам является «владельцем» госпорталов, поэтому qamqor.gov.kz → gov.kz
  if (lastTwo === 'gov.kz') {
    return lastTwo;
  }
  if (MULTI_PART_SUFFIXES.has(lastTwo)) {
    return labels.slice(-3).join('.');
  }
  return lastTwo;
}

function isOfficial(registrable: string): boolean {
  return ALL_OFFICIAL.includes(registrable);
}

function extractRawHost(raw: string): string {
  const withoutScheme = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const hostPart = withoutScheme.split(/[/?#]/)[0] ?? '';
  const afterAt = hostPart.includes('@')
    ? hostPart.slice(hostPart.lastIndexOf('@') + 1)
    : hostPart;
  return afterAt.replace(/:\d+$/, '');
}

function computeLevel(score: number): LinkRiskLevel {
  if (score >= 45) return 'danger';
  if (score >= 15) return 'caution';
  return 'low';
}

/**
 * Анализирует ссылку и возвращает уровень риска с перечнем найденных признаков.
 */
export function analyzeLink(rawInput: string): LinkAnalysis {
  const input = rawInput.trim().replace(/^<|>$/g, '');
  const base: LinkAnalysis = {
    input,
    level: 'invalid',
    score: 0,
    schemeAssumed: false,
    findings: [],
  };
  if (!input) {
    return base;
  }

  const findings: LinkFinding[] = [];

  if (/^(javascript|data|vbscript|file):/i.test(input)) {
    return {
      ...base,
      level: 'danger',
      score: 100,
      findings: [{ id: 'dangerousScheme', points: 100 }],
    };
  }

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input);
  const candidate = hasScheme ? input : `https://${input}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return base;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return {
      ...base,
      level: 'danger',
      score: 100,
      findings: [{ id: 'dangerousScheme', points: 100, detail: url.protocol }],
    };
  }

  const hostname = url.hostname.toLowerCase();
  if (!hostname || (!hostname.includes('.') && !hostname.startsWith('['))) {
    return base;
  }

  const rawHost = extractRawHost(input);
  const registrable = getRegistrableDomain(hostname);
  const labels = hostname.split('.');
  const tld = labels[labels.length - 1] ?? '';

  if (url.protocol === 'http:') {
    findings.push({ id: 'noHttps', points: 15 });
  }

  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const isIpv6 = hostname.startsWith('[');
  if (isIpv4 || isIpv6) {
    findings.push({ id: 'ipHost', points: 40 });
  }

  if (/[a-z]/i.test(rawHost) && /[Ѐ-ӿ]/.test(rawHost)) {
    findings.push({ id: 'mixedScripts', points: 50 });
  } else if (labels.some((label) => label.startsWith('xn--') && !IDN_TLDS.has(label))) {
    findings.push({ id: 'punycode', points: 35 });
  }

  // https://kaspi.kz@evil.example — браузер откроет evil.example, а «kaspi.kz» лишь имя пользователя
  if (url.username || url.password) {
    findings.push({ id: 'atSign', points: 40 });
  }

  if (SHORTENERS.has(registrable) || SHORTENERS.has(hostname)) {
    findings.push({ id: 'shortener', points: 20 });
  }

  const official = isOfficial(registrable);

  if (!official && !isIpv4 && !isIpv6) {
    const hostLower = hostname;
    const pathLower = `${url.pathname}${url.search}`.toLowerCase();
    // Короткие бренды (bcc, olx) ищем только как отдельное слово домена, чтобы не ловить «abcc.com»
    const hostTokens = hostLower.split(/[.-]/);
    let brandHit: string | null = null;
    for (const brand of Object.keys(OFFICIAL_DOMAINS)) {
      const matched = hostTokens.some(
        (token) => token === brand || (brand.length >= 5 && token.includes(brand)),
      );
      if (matched) {
        brandHit = brand;
        break;
      }
    }
    if (brandHit) {
      findings.push({
        id: 'brandImpersonation',
        points: 50,
        detail: OFFICIAL_DOMAINS[brandHit].join(', '),
      });
    } else {
      const registrableName = registrable.split('.')[0] ?? '';
      let lookalike: string | null = null;
      for (const domain of ALL_OFFICIAL) {
        const officialName = domain.split('.')[0] ?? '';
        if (officialName.length < 4) continue;
        const distance = levenshtein(registrableName, officialName);
        if (
          distance > 0 &&
          distance <= 2 &&
          registrableName.length >= officialName.length - 1
        ) {
          lookalike = domain;
          break;
        }
      }
      if (lookalike) {
        findings.push({ id: 'lookalike', points: 50, detail: lookalike });
      }
      for (const brand of Object.keys(OFFICIAL_DOMAINS)) {
        if (brand.length >= 4 && pathLower.includes(brand)) {
          findings.push({
            id: 'brandInPath',
            points: 20,
            detail: OFFICIAL_DOMAINS[brand].join(', '),
          });
          break;
        }
      }
    }
  }

  if (SUSPICIOUS_TLDS.has(tld)) {
    findings.push({ id: 'suspiciousTld', points: 15, detail: `.${tld}` });
  }

  const subdomainCount = labels.length - registrable.split('.').length;
  if (subdomainCount >= 3) {
    findings.push({ id: 'manySubdomains', points: 10 });
  }

  const hyphens = (registrable.match(/-/g) ?? []).length;
  if (hyphens >= 2) {
    findings.push({ id: 'manyHyphens', points: 10 });
  }

  const fullLower = url.href.toLowerCase();
  const sensitiveHit = SENSITIVE_WORDS.find((word) => fullLower.includes(word));
  if (sensitiveHit && !official) {
    findings.push({ id: 'sensitiveWords', points: 10, detail: sensitiveHit });
  }

  if (url.port && url.port !== '80' && url.port !== '443') {
    findings.push({ id: 'customPort', points: 10, detail: url.port });
  }

  if (url.href.length > 120) {
    findings.push({ id: 'longUrl', points: 5 });
  }

  const score = Math.min(
    100,
    findings.reduce((sum, item) => sum + item.points, 0),
  );

  if (official && score < 15) {
    findings.push({ id: 'officialDomain', points: 0, detail: registrable });
  }

  return {
    input,
    level: computeLevel(score),
    score,
    hostname,
    registrableDomain: registrable,
    schemeAssumed: !hasScheme,
    findings,
  };
}
