import { describe, expect, it } from 'vitest';
import { analyzePasswordStrength } from '@/utils/passwordStrength';

describe('passwordStrength.ts', () => {
  it('возвращает нулевую энтропию и уровень empty для пустой строки', () => {
    const result = analyzePasswordStrength('');

    expect(result.length).toBe(0);
    expect(result.entropyBits).toBe(0);
    expect(result.level).toBe('empty');
    expect(result.crackTime.unit).toBe('none');
    expect(result.adviceKeys).toHaveLength(0);
  });

  it('распознаёт словарные и слабые пароли с низкой энтропией', () => {
    const common = analyzePasswordStrength('123456');
    const commonWord = analyzePasswordStrength('password');

    expect(common.hasCommonPattern).toBe(true);
    expect(common.level).toBe('veryWeak');
    expect(common.crackTime.unit).toBe('instant');
    expect(common.adviceKeys).toContain('avoidCommon');

    expect(commonWord.hasCommonPattern).toBe(true);
    expect(commonWord.level).toBe('veryWeak');
  });

  it('снижает оценку за повторы и последовательности по сравнению с разнообразным паролем', () => {
    const repetitive = analyzePasswordStrength('aaaa1234bbbb');
    const diverse = analyzePasswordStrength('a9K!mQ2#b7Zp');

    expect(repetitive.hasRepeats).toBe(true);
    expect(repetitive.hasSequence).toBe(true);
    expect(diverse.entropyBits).toBeGreaterThan(repetitive.entropyBits);
  });

  it('корректно классифицирует длинные сложные пароли как strong/veryStrong', () => {
    const strong = analyzePasswordStrength('K9#tL!v2$mQp8@xR4&zW');

    expect(strong.hasLowercase).toBe(true);
    expect(strong.hasUppercase).toBe(true);
    expect(strong.hasDigits).toBe(true);
    expect(strong.hasSymbols).toBe(true);
    expect(strong.entropyBits).toBeGreaterThanOrEqual(80);
    expect(strong.level).toBe('veryStrong');
    expect(['centuries', 'millennia']).toContain(strong.crackTime.unit);
  });
});
