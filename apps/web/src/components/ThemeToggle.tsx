import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ToggleButton, ToggleButtonGroup, Tooltip } from '@heroui/react';
import { Display, Moon, Sun } from '@gravity-ui/icons';
import { applyTheme, getStoredTheme, resolveTheme, THEME_CHANGE_EVENT, type Theme } from '@/lib/appearance';

interface Props {
  /** toggle: one icon button that flips light/dark (header). segmented: light / dark / system (Settings). */
  variant?: 'toggle' | 'segmented';
}

const OPTIONS = [
  { id: 'light', Icon: Sun },
  { id: 'dark', Icon: Moon },
  { id: 'system', Icon: Display },
] as const;

/**
 * The kit's ThemeSwitcher, kept on Mindoist's own theme store (lib/appearance:
 * the stored preference, the browser theme-color and the settings backup).
 */
export function ThemeToggle({ variant = 'toggle' }: Props) {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<Theme>(getStoredTheme);
  const resolved = resolveTheme(theme);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyTheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  // The header and Settings can show a switch at the same time: follow changes made by the other one.
  useEffect(() => {
    const handleChange = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      setTheme(current => (current === next ? current : next));
    };
    window.addEventListener(THEME_CHANGE_EVENT, handleChange);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, handleChange);
  }, []);

  if (variant === 'segmented') {
    return (
      <ToggleButtonGroup
        aria-label={t('appearance.label', { ns: 'common' })}
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[theme]}
        onSelectionChange={keys => {
          const [next] = [...keys];
          if (next === 'light' || next === 'dark' || next === 'system') setTheme(next);
        }}
        data-testid="theme-switcher"
      >
        {OPTIONS.map(({ id, Icon }) => (
          <ToggleButton key={id} id={id} data-testid={`theme-${id}`}>
            <Icon />
            {t(`appearance.${id}`, { ns: 'common', defaultValue: id })}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    );
  }

  // Flip the visible appearance, not the stored one, so "system" never needs a second click.
  const next = resolved === 'dark' ? 'light' : 'dark';
  const label = t('common:themeToggle', { theme: resolved });
  return (
    <Tooltip delay={300}>
      <Button isIconOnly size="sm" variant="ghost" aria-label={label} data-testid="theme-toggle" data-resolved-theme={resolved} onPress={() => setTheme(next)}>
        {resolved === 'dark' ? <Sun /> : <Moon />}
      </Button>
      <Tooltip.Content>
        <p>{label}</p>
      </Tooltip.Content>
    </Tooltip>
  );
}
