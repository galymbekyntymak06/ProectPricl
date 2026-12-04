import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@/i18n';
import App from '@/App';

describe('Каркас приложения — этап 1', () => {
  it('отображает заголовок главного экрана и кнопку перехода к сканеру', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: /узнай, что я о тебе знаю|discover what i know/i,
      }),
    ).toHaveAttribute('href', '/scanner');
  });
});
