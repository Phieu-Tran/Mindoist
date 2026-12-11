import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Link, buttonVariants } from '@heroui/react';
import { Navbar } from '@/ui/blocks/navbar/component';
import { Footer } from '@/ui/blocks/footer/component';
import { ThemeToggle } from './ThemeToggle';
import { GITHUB_URL, getPublicLocale, getStatusPageUrl, publicCopy } from '../lib/publicContent';
import { cn } from '../lib/utils';

function Brand() {
  return (
    <>
      <img src="/favicon.svg" alt="" aria-hidden="true" width="28" height="28" className="size-7 rounded-lg" />
      <span>Mindoist</span>
    </>
  );
}

function LanguageButton() {
  const { i18n, t } = useTranslation();
  const vi = getPublicLocale(i18n.resolvedLanguage) === 'vi';
  return (
    <Button size="sm" variant="ghost" className="hidden sm:inline-flex" onPress={() => void i18n.changeLanguage(vi ? 'en' : 'vi')}>
      {vi ? t('language.en') : t('language.vi')}
    </Button>
  );
}

/** The public pages' top bar: the kit's Navbar with the site links, language, theme and the two auth actions. */
export function PublicHeader({ current }: { current?: string }) {
  const { i18n } = useTranslation();
  const copy = publicCopy[getPublicLocale(i18n.resolvedLanguage)].nav;
  return (
    <Navbar
      brand={<Brand />}
      current={current}
      skipTo="main-content"
      links={[
        { label: copy.features, href: '/#features' },
        { label: copy.privacy, href: '/privacy' },
        { label: copy.terms, href: '/terms' },
        { label: copy.github, href: GITHUB_URL },
      ]}
      actions={(
        <>
          <LanguageButton />
          <ThemeToggle />
          <Link href="/login" className="hidden px-2 text-sm font-medium text-foreground no-underline sm:inline-flex">{copy.login}</Link>
          <Link href="/register" className={buttonVariants({ variant: 'primary', size: 'sm', className: 'no-underline' })}>{copy.register}</Link>
        </>
      )}
    />
  );
}

/** The public pages' footer: the kit's Footer with product, legal and project links. */
export function PublicFooter({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const locale = getPublicLocale(i18n.resolvedLanguage);
  const copy = publicCopy[locale].nav;
  const statusPageUrl = getStatusPageUrl();
  return (
    <Footer
      className={className}
      brand={<Brand />}
      blurb={publicCopy[locale].landing.description}
      columns={[
        { title: 'Mindoist', links: [{ label: copy.home, href: '/' }, { label: copy.features, href: '/#features' }, { label: copy.login, href: '/login' }] },
        { title: copy.legal, links: [{ label: copy.privacy, href: '/privacy' }, { label: copy.terms, href: '/terms' }] },
        {
          title: copy.github,
          links: [
            { label: copy.github, href: GITHUB_URL },
            ...(statusPageUrl ? [{ label: copy.status, href: statusPageUrl }] : []),
          ],
        },
      ]}
      bottom={<span>© 2026 Mindoist</span>}
    />
  );
}

/** Home, privacy and terms links under the auth card. */
export function AuthLegalLinks({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const copy = publicCopy[getPublicLocale(i18n.resolvedLanguage)].nav;
  return (
    <nav className={cn('flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs', className)} aria-label={copy.legal}>
      <Link href="/" className="text-xs text-muted">{copy.home}</Link>
      <Link href="/privacy" target="_blank" className="text-xs text-muted">{copy.privacy}</Link>
      <Link href="/terms" target="_blank" className="text-xs text-muted">{copy.terms}</Link>
    </nav>
  );
}

export function PublicPage({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-background text-foreground">{children}</div>;
}
