import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.removeItem('theme');
    document.documentElement.classList.remove('light', 'dark');
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem('theme');
    document.documentElement.classList.remove('light', 'dark');
  });

  it('toggles the resolved theme and persists it', async () => {
    const user = userEvent.setup();
    localStorage.setItem('theme', 'light');
    render(<ThemeToggle />);

    const toggle = screen.getByTestId('theme-toggle');
    expect(toggle).toHaveAttribute('data-resolved-theme', 'light');

    await user.click(toggle);

    await waitFor(() => expect(localStorage.getItem('theme')).toBe('dark'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(toggle).toHaveAttribute('data-resolved-theme', 'dark');
  });

  it('syncs a change made in one instance to another rendered at the same time (header + Settings)', async () => {
    const user = userEvent.setup();
    localStorage.setItem('theme', 'light');
    render(
      <>
        <ThemeToggle />
        <ThemeToggle variant="segmented" />
      </>,
    );
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('data-resolved-theme', 'light');

    await user.click(screen.getByTestId('theme-toggle'));

    await waitFor(() => expect(screen.getByTestId('theme-dark')).toHaveAttribute('aria-checked', 'true'));
  });

  it('offers light, dark and system in Settings', async () => {
    const user = userEvent.setup();
    localStorage.setItem('theme', 'light');
    render(<ThemeToggle variant="segmented" />);

    await user.click(screen.getByTestId('theme-system'));

    await waitFor(() => expect(localStorage.getItem('theme')).toBe('system'));
  });
});
