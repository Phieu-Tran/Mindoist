import { RouterProvider, Toast } from '@heroui/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { KitI18nProvider } from '@/ui/composites/_i18n/i18n';
import AppWorkspace from './AppWorkspace';

const isExternal = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//');

/**
 * Stable route entry; feature orchestration lives outside the router shell.
 *
 * HeroUI's RouterProvider makes every kit/HeroUI `Link` and `href` navigate
 * through TanStack Router instead of reloading the page, and KitI18nProvider
 * gives the kit components the app's language (English or Vietnamese).
 */
export default function App() {
  const router = useRouter();
  const { i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith('vi') ? 'vi-VN' : 'en-US';
  return (
    <RouterProvider
      navigate={(to) => {
        if (isExternal(to)) window.location.assign(to);
        else void router.navigate({ to: to as never });
      }}
      useHref={(to) => (isExternal(to) ? to : router.buildLocation({ to: to as never }).href)}
    >
      <KitI18nProvider locale={locale}>
        <AppWorkspace />
        <Toast.Provider placement="bottom end" />
      </KitI18nProvider>
    </RouterProvider>
  );
}
