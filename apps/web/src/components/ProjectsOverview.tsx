import { Button, Card } from '@heroui/react';
import { ArrowRight, FolderOpen, Plus } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import type { Project } from '@mindoist/shared/types';
import { PageHeader } from '@/ui/blocks/page-header/component';
import { EmptyBlock } from '@/ui/blocks/empty-block/component';
import { projectColorClass } from '@/lib/project-colors';

interface Props {
  projects: Project[];
  onCreate: () => void;
  onSelect: (projectId: string) => void;
}

/** Every top-level project as a card, with "New project" in the page header. */
export function ProjectsOverview({ projects, onCreate, onSelect }: Props) {
  const { t } = useTranslation('tasks');
  const rootProjects = projects.filter(project => !project.parentId);

  return (
    <section aria-labelledby="projects-overview-title" className="mx-auto w-full max-w-5xl">
      <PageHeader
        pretitle={t('projects.overviewEyebrow')}
        title={<span id="projects-overview-title">{t('sidebar.projects')}</span>}
        description={t('projects.overviewSubtitle')}
        actions={(
          <Button onPress={onCreate}>
            <Plus />
            {t('projects.newProject')}
          </Button>
        )}
      />

      {rootProjects.length === 0 ? (
        <EmptyBlock
          dashed
          icon={<FolderOpen />}
          title={t('projects.emptyTitle')}
          description={t('projects.emptyDescription')}
          actions={<Button onPress={onCreate}>{t('projects.createProjectTitle')}</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rootProjects.map(project => {
            const childCount = projects.filter(item => item.parentId === project.id).length;
            return (
              <Card key={project.id} className="group p-0 transition-shadow hover:shadow-overlay">
                <button
                  type="button"
                  onClick={() => onSelect(project.id)}
                  className="flex min-h-28 w-full items-center gap-4 rounded-[inherit] p-5 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <span className={`h-10 w-2 shrink-0 rounded-full ${projectColorClass(project.color)}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-base font-semibold">{project.name}</strong>
                    <span className="mt-1 block text-sm text-muted">
                      {t(`projects.templates.${project.type}.name`)}
                      {childCount > 0 ? ` · ${t('projects.subprojectCount', { count: childCount })}` : ''}
                    </span>
                  </span>
                  <ArrowRight className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
