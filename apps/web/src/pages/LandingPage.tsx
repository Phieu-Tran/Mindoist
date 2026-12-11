import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Chip, Link, buttonVariants } from '@heroui/react';
import { ArrowUpRightFromSquare, Calendar, Check, LayoutCells, Pulse, ShieldCheck, Tray } from '@gravity-ui/icons';
import { CallToAction, FeatureGrid, Hero } from '@/ui/blocks/marketing-sections/component';
import { PublicFooter, PublicHeader, PublicPage } from '../components/PublicSiteChrome';
import { GITHUB_URL, getPublicLocale, getStatusPageUrl, publicCopy } from '../lib/publicContent';

const featureIcons = [<Tray key="inbox" />, <LayoutCells key="board" />, <ShieldCheck key="private" />];

/** A still of the app for the hero: sidebar, My Day with two tasks and the planning calendar. */
function ProductShot({ copy }: { copy: (typeof publicCopy)[keyof typeof publicCopy]['landing'] }) {
  return (
    <Card className="p-2" aria-label={copy.previewLabel}>
      <div className="grid min-h-96 overflow-hidden rounded-2xl bg-background sm:grid-cols-[0.38fr_0.62fr]">
        <div className="border-b border-separator bg-surface p-5 sm:border-e sm:border-b-0">
          <div className="flex items-center gap-2 font-semibold">
            <img src="/favicon.svg" alt="" aria-hidden="true" className="size-7 rounded-lg" />
            Mindoist
          </div>
          <div className="mt-8 flex flex-col gap-1 text-sm text-muted">
            <div className="rounded-lg bg-accent-soft px-3 py-2 font-medium text-accent-soft-foreground">{copy.previewToday}</div>
            <div className="px-3 py-2">Inbox</div>
            <div className="px-3 py-2">Projects</div>
            <div className="px-3 py-2">{copy.previewCalendar}</div>
          </div>
        </div>
        <div className="p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <p className="text-xl font-semibold">{copy.previewToday}</p>
            <Chip size="sm" variant="soft" color="accent">2 tasks</Chip>
          </div>
          <div className="mt-6 flex flex-col gap-3">
            {[copy.previewTaskOne, copy.previewTaskTwo].map((task, index) => (
              <div key={task} className="flex items-center gap-3 rounded-xl bg-surface px-4 py-3">
                <span className="size-4 shrink-0 rounded-full border-2 border-accent" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm font-medium">{task}</span>
                <span className="text-xs text-muted tabular-nums">{index === 0 ? '09:30' : '14:00'}</span>
              </div>
            ))}
          </div>
          <div className="mt-7 rounded-xl bg-surface p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Calendar className="text-accent" aria-hidden="true" />
              {copy.previewCalendar}
            </div>
            <div className="mt-4 grid grid-cols-5 gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map(day => <span key={day} className="h-14 rounded-lg bg-background" />)}
            </div>
            <div className="mt-2 rounded-lg bg-accent-soft px-3 py-2 text-xs font-medium text-accent-soft-foreground">{copy.previewProject}</div>
          </div>
        </div>
      </div>
    </Card>
  );
}

/** Public landing page, stacked from the kit's marketing sections. */
export function LandingPage() {
  const { i18n } = useTranslation();
  const locale = getPublicLocale(i18n.resolvedLanguage);
  const copy = publicCopy[locale].landing;
  const nav = publicCopy[locale].nav;
  const statusPageUrl = getStatusPageUrl();

  useEffect(() => {
    document.title = 'Mindoist';
  }, []);

  return (
    <PublicPage>
      <PublicHeader current="/" />
      <main id="main-content">
        <Hero
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.description}
          actions={(
            <>
              <Link href="/register" className={buttonVariants({ variant: 'primary', className: 'no-underline' })}>{copy.primaryAction}</Link>
              <Link href={GITHUB_URL} target="_blank" className={buttonVariants({ variant: 'secondary', className: 'no-underline' })}>
                {copy.secondaryAction}
              </Link>
            </>
          )}
          media={<ProductShot copy={copy} />}
        />

        <FeatureGrid
          id="features"
          className="scroll-mt-20"
          title={copy.featuresTitle}
          subtitle={copy.featuresDescription}
          features={copy.features.map((feature, index) => ({ icon: featureIcons[index], title: feature.title, text: feature.body }))}
        />

        <section aria-labelledby="calendar-title" className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-3">
            <Chip variant="soft" color="accent" className="self-start">{copy.calendarEyebrow}</Chip>
            <h2 id="calendar-title" className="max-w-[18ch] text-3xl font-semibold tracking-tight">{copy.calendarTitle}</h2>
            <p className="max-w-2xl text-muted">{copy.calendarDescription}</p>
          </div>
          <Card>
            <Card.Content>
              <ul className="flex flex-col gap-3">
                {copy.calendarPoints.map(point => (
                  <li key={point} className="flex gap-3 text-sm leading-6">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </Card.Content>
          </Card>
        </section>

        {statusPageUrl ? (
          <section aria-labelledby="status-title" className="mx-auto w-full max-w-6xl px-4">
            <Card>
              <Card.Content className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                    <Pulse aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-accent">{copy.statusEyebrow}</p>
                    <h2 id="status-title" className="mt-1 text-xl font-semibold tracking-tight">{copy.statusTitle}</h2>
                    <p className="mt-2 max-w-2xl text-sm text-muted">{copy.statusDescription}</p>
                  </div>
                </div>
                <Link href={statusPageUrl} target="_blank" className={buttonVariants({ variant: 'secondary', className: 'shrink-0 no-underline' })}>
                  {copy.statusLink}
                  <ArrowUpRightFromSquare aria-hidden="true" />
                </Link>
              </Card.Content>
            </Card>
          </section>
        ) : null}

        <CallToAction
          title={copy.ctaTitle}
          text={copy.ctaBody}
          actions={(
            <>
              <Link href="/register" className={buttonVariants({ variant: 'secondary', className: 'no-underline' })}>{copy.primaryAction}</Link>
              <Link href="/login" className={buttonVariants({ variant: 'ghost', className: 'text-accent-foreground no-underline' })}>{nav.login}</Link>
            </>
          )}
        />
      </main>
      <PublicFooter />
    </PublicPage>
  );
}
