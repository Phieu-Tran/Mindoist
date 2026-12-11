import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Chip, Separator } from '@heroui/react';
import { ScrollSpy } from '@/ui/composites/scroll-spy/component';
import { PublicFooter, PublicHeader, PublicPage } from '../components/PublicSiteChrome';
import { getPublicLocale, publicCopy, type LegalSection } from '../lib/publicContent';

type LegalKind = 'privacy' | 'terms';

/** Privacy policy and terms: long legal text with an "On this page" ScrollSpy rail (kit recipe). */
export function LegalPage({ kind }: { kind: LegalKind }) {
  const { i18n } = useTranslation();
  const locale = getPublicLocale(i18n.resolvedLanguage);
  const page = publicCopy[locale][kind];
  const sections = page.sections as readonly LegalSection[];

  useEffect(() => {
    document.title = `${page.title} · Mindoist`;
  }, [page.title]);

  return (
    <PublicPage>
      <PublicHeader current={`/${kind}`} />
      <main id="main-content" className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:py-16 lg:grid-cols-[14rem_minmax(0,46rem)] lg:justify-center">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <ScrollSpy
              aria-label={page.title}
              items={sections.map(section => ({ id: section.id, label: section.title.replace(/^\d+\.\s*/, '') }))}
            />
          </div>
        </aside>

        <article>
          <header className="flex flex-col gap-4 pb-8">
            <Chip variant="soft" color="accent" className="self-start">Mindoist</Chip>
            <h1 className="text-4xl font-semibold tracking-tight">{page.title}</h1>
            <p className="max-w-2xl text-muted">{page.description}</p>
            <p className="text-sm font-medium">{page.effective}</p>
          </header>
          <Separator />
          <div className="flex flex-col gap-10 pt-10">
            {sections.map(section => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
                <div className="mt-3 flex flex-col gap-3 leading-7 text-muted">
                  {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                  {section.bullets && (
                    <ul className="list-disc space-y-2 ps-5 marker:text-accent">
                      {section.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>
        </article>
      </main>
      <PublicFooter />
    </PublicPage>
  );
}
