export type PasswordStrengthLevel =
  'empty' | 'veryWeak' | 'weak' | 'medium' | 'strong' | 'veryStrong';

export type CrackTimeUnit =
  | 'none'
  | 'instant'
  | 'seconds'
  | 'minutes'
  | 'hours'
  | 'days'
  | 'years'
  | 'centuries'
  | 'millennia';

export type PasswordAdviceKey =
  | 'addLength'
  | 'addUppercase'
  | 'addLowercase'
  | 'addDigits'
  | 'addSymbols'
  | 'avoidCommon'
  | 'avoidRepeats'
  | 'avoidSequence'
  | 'usePassphrase';

export interface CrackTimeEstimate {
  unit: CrackTimeUnit;
  value: number;
}

export interface PasswordAnalysis {
  length: number;
  entropyBits: number;
  scorePercent: number;
  level: PasswordStrengthLevel;
  crackTime: CrackTimeEstimate;
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasDigits: boolean;
  hasSymbols: boolean;
  hasCommonPattern: boolean;
  hasRepeats: boolean;
  hasSequence: boolean;
  adviceKeys: PasswordAdviceKey[];
}

const COMMON_PASSWORDS = new Set([
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password1',
  'password123',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  '111111',
  '000000',
  'admin',
  'admin123',
  'letmein',
  'welcome',
  'iloveyou',
  'abc123',
  'monkey',
  'dragon',
  'passw0rd',
  'йцукен',
  'пароль',
]);

const KEYBOARD_AND_ALPHA_SEQUENCES = [
  '0123456789',
  '9876543210',
  'abcdefghijklmnopqrstuvwxyz',
  'zyxwvutsrqponmlkjihgfedcba',
  'qwertyuiopasdfghjklzxcvbnm',
  'йцукенгшщзхъфывапролджэячсмитьбю',
  'абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
];

/** Проверяет наличие последовательностей длиной от 4 символов (например, 1234, abcd, qwerty) */
function containsSequentialRun(input: string): boolean {
  const lower = input.toLowerCase();
  if (lower.length < 4) {
    return false;
  }
  for (let i = 0; i <= lower.length - 4; i++) {
    const chunk = lower.slice(i, i + 4);
    for (const seq of KEYBOARD_AND_ALPHA_SEQUENCES) {
      if (seq.includes(chunk)) {
        return true;
      }
    }
  }
  return false;
}

/** Переводит энтропию в примерное время оффлайн-перебора (~10^10 попыток/сек) */
function estimateCrackTimeFromEntropy(entropyBits: number): CrackTimeEstimate {
  if (entropyBits <= 0) {
    return { unit: 'none', value: 0 };
  }

  // Среднее время перебора: 2^(entropy - 1) попыток на скорости 10^10/сек
  const guessesPerSecond = 1e10;
  const seconds = Math.pow(2, Math.max(0, entropyBits - 1)) / guessesPerSecond;

  if (seconds < 1) {
    return { unit: 'instant', value: 0 };
  }
  if (seconds < 60) {
    return { unit: 'seconds', value: Math.max(1, Math.round(seconds)) };
  }
  const minutes = seconds / 60;
  if (minutes < 60) {
    return { unit: 'minutes', value: Math.max(1, Math.round(minutes)) };
  }
  const hours = minutes / 60;
  if (hours < 24) {
    return { unit: 'hours', value: Math.max(1, Math.round(hours)) };
  }
  const days = hours / 24;
  if (days < 365) {
    return { unit: 'days', value: Math.max(1, Math.round(days)) };
  }
  const years = days / 365.25;
  if (years < 100) {
    return { unit: 'years', value: Math.max(1, Math.round(years)) };
  }
  const centuries = years / 100;
  if (centuries < 10) {
    return { unit: 'centuries', value: Math.max(1, Math.round(centuries)) };
  }
  const millennia = years / 1000;
  return {
    unit: 'millennia',
    value: Math.min(1000, Math.max(1, Math.round(millennia))),
  };
}

/**
 * Локально оценивает надёжность и энтропию пароля без сохранения и отправки данных.
 */
export function analyzePasswordStrength(password: string): PasswordAnalysis {
  if (password.length === 0) {
    return {
      length: 0,
      entropyBits: 0,
      scorePercent: 0,
      level: 'empty',
      crackTime: { unit: 'none', value: 0 },
      hasLowercase: false,
      hasUppercase: false,
      hasDigits: false,
      hasSymbols: false,
      hasCommonPattern: false,
      hasRepeats: false,
      hasSequence: false,
      adviceKeys: [],
    };
  }

  const hasLowercase = /[a-zа-яё]/.test(password);
  const hasUppercase = /[A-ZА-ЯЁ]/.test(password);
  const hasDigits = /\d/.test(password);
  const hasSymbols = /[^a-zA-Zа-яА-ЯёЁ0-9\s]/.test(password) || /\s/.test(password);

  let poolSize = 0;
  if (hasLowercase) poolSize += 26;
  if (hasUppercase) poolSize += 26;
  if (hasDigits) poolSize += 10;
  if (hasSymbols) poolSize += 33;
  if (poolSize === 0) poolSize = 26;

  // Учитываем число уникальных символов, чтобы повторы не завышали энтропию
  const uniqueChars = new Set(password).size;
  const diversityFactor = 0.45 + 0.55 * (uniqueChars / password.length);
  let entropyBits = password.length * Math.log2(poolSize) * diversityFactor;

  const lower = password.toLowerCase().trim();
  const hasCommonPattern = COMMON_PASSWORDS.has(lower);
  const hasRepeats = /(.)\1{2,}/.test(password);
  const hasSequence = containsSequentialRun(password);

  if (hasCommonPattern) {
    entropyBits = Math.min(entropyBits, 14);
  } else {
    if (hasRepeats) {
      entropyBits *= 0.72;
    }
    if (hasSequence) {
      entropyBits *= 0.75;
    }
  }

  const roundedEntropy = Math.max(1, Math.round(entropyBits));
  const scorePercent = Math.max(
    4,
    Math.min(100, Math.round((roundedEntropy / 96) * 100)),
  );

  let level: PasswordStrengthLevel;
  if (roundedEntropy < 28) {
    level = 'veryWeak';
  } else if (roundedEntropy < 42) {
    level = 'weak';
  } else if (roundedEntropy < 60) {
    level = 'medium';
  } else if (roundedEntropy < 80) {
    level = 'strong';
  } else {
    level = 'veryStrong';
  }

  const adviceKeys: PasswordAdviceKey[] = [];
  if (hasCommonPattern) adviceKeys.push('avoidCommon');
  if (password.length < 12) adviceKeys.push('addLength');
  if (!hasUppercase) adviceKeys.push('addUppercase');
  if (!hasLowercase) adviceKeys.push('addLowercase');
  if (!hasDigits) adviceKeys.push('addDigits');
  if (!hasSymbols) adviceKeys.push('addSymbols');
  if (hasRepeats) adviceKeys.push('avoidRepeats');
  if (hasSequence) adviceKeys.push('avoidSequence');
  if (adviceKeys.length === 0 && password.length < 16) {
    adviceKeys.push('usePassphrase');
  }

  return {
    length: password.length,
    entropyBits: roundedEntropy,
    scorePercent,
    level,
    crackTime: estimateCrackTimeFromEntropy(roundedEntropy),
    hasLowercase,
    hasUppercase,
    hasDigits,
    hasSymbols,
    hasCommonPattern,
    hasRepeats,
    hasSequence,
    adviceKeys,
  };
}
