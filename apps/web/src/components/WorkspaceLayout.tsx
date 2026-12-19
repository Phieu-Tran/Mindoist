import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Form, Input, Kbd, Label, Popover, TextField } from '@heroui/react';
import {
  ArrowRightFromSquare,
  Calendar,
  ChartColumn,

  FolderOpen,
  Gear,
  Hourglass,
  Magnifier,
  Plus,
  ShieldCheck,
  Sun,
  Tag as TagIcon,
} from '@gravity-ui/icons';
import { SidebarLayout } from '@/ui/blocks/sidebar-layout/component';
import { UserMenu } from '@/ui/blocks/header-menus/component';
import type { SideNavItem, SideNavSection } from '@/ui/composites/side-nav/component';
import { useAppShell } from '@/ui/composites/app-shell/component';
import { viewToRoute } from '@/lib/app-routing';
import { projectColorClass } from '@/lib/project-colors';
import { cn } from '@/lib/utils';
import { useSyncInvalidation } from '@/hooks/useSyncInvalidation';
import { ThemeToggle } from './ThemeToggle';
import { SyncCenter } from './SyncCenter';
import type { SidebarView } from '@/hooks/useApi';
import type { Project, Tag } from '@mindoist/shared/types';

const REVIEW_VIEWS: SidebarView[] = ['summary', 'completed', 'notes', 'trashed'];

export interface WorkspaceLayoutProps {
  children: ReactNode;
  sidebarView: SidebarView;
  currentProjectId?: string;
  currentTagId?: string;
  counts: { inbox: number; today: number; next7: number; overdue: number; completed: number };
  projects: Project[];
  tags?: Tag[];
  user: { name?: string | null; email: string };
  onSidebarSelect: (view: SidebarView, projectId?: string, tagId?: string) => void;
  onLogout: () => void;
  onNewProject?: () => void;
  onCreateTag?: (name: string) => Promise<Tag>;
  viewTitle: string;
  isAdmin?: boolean;
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function Brand({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2 font-semibold" data-testid="sidebar-brand">
      <img src="/favicon.svg" alt="" width="28" height="28" className="size-7 shrink-0 rounded-lg" aria-hidden="true" />
      {!collapsed && <span className="truncate">{t('app.title', { ns: 'common' })}</span>}
    </span>
  );
}

/** "Add project" in the Projects section title. On phones it closes the drawer first, so the dialog is not opened behind it. */
function AddProjectButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation('tasks');
  const shell = useAppShell();
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      className="size-6 min-w-6"
      aria-label={t('projects.addProject')}
      data-testid="sidebar-add-project"
      onPress={() => { shell?.closeMobileNav(); onPress(); }}
    >
      <Plus className="size-3.5" />
    </Button>
  );
}

/** "Add tag" in the Tags section title: a small popover with one field. */
function AddTagButton({ tags, onCreateTag, onSelectTag }: { tags: Tag[]; onCreateTag: (name: string) => Promise<Tag>; onSelectTag: (id: string) => void }) {
  const { t } = useTranslation('tasks');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const value = name.trim();
    if (!value || busy) return;
    const existing = tags.find(tag => tag.name.localeCompare(value, undefined, { sensitivity: 'accent' }) === 0);
    if (existing) {
      setOpen(false);
      setName('');
      onSelectTag(existing.id);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const tag = await onCreateTag(value);
      setOpen(false);
      setName('');
      onSelectTag(tag.id);
    } catch {
      setError(t('tags.createError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popover isOpen={open} onOpenChange={next => { setOpen(next); if (!next) setError(''); }}>
      <Button isIconOnly size="sm" variant="ghost" className="size-6 min-w-6" aria-label={t('tags.addTag')} data-testid="sidebar-add-tag">
        <Plus className="size-3.5" />
      </Button>
      <Popover.Content placement="right top" className="w-64">
        <Popover.Dialog>
          <Form
            className="flex flex-col gap-2"
            onSubmit={event => { event.preventDefault(); void submit(); }}
          >
            <TextField value={name} onChange={setName} isInvalid={Boolean(error)} autoFocus>
              <Label>{t('tags.namePlaceholder')}</Label>
              <Input placeholder={t('tags.namePlaceholder')} data-testid="sidebar-tag-input" />
            </TextField>
            {error && <p role="alert" className="text-xs text-danger">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="tertiary" onPress={() => setOpen(false)}>{t('tags.cancel')}</Button>
              <Button size="sm" type="submit" isPending={busy} isDisabled={!name.trim()} data-testid="sidebar-tag-submit">{t('tags.addTag')}</Button>
            </div>
          </Form>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

/**
 * The signed-in frame, built from the kit's SidebarLayout: navigation on the
 * left (a drawer on narrow screens), and a header with search / quick add,
 * the theme switch and the account menu.
 */
export function WorkspaceLayout({
  children,
  sidebarView,
  currentProjectId,
  currentTagId,
  counts,
  projects,
  tags = [],
  user,
  onSidebarSelect,
  onLogout,
  onNewProject,
  onCreateTag,
  viewTitle,
  isAdmin = false,
}: WorkspaceLayoutProps) {
  const { t } = useTranslation('tasks');
  useSyncInvalidation();

  const sections = useMemo<SideNavSection[]>(() => {
    const view = (id: SidebarView, label: string, icon: ReactNode, badge?: number): SideNavItem => ({
      id: `view:${id}`,
      label,
      icon,
      href: viewToRoute(id),
      badge: badge ? badge : undefined,
      attributes: { 'data-testid': `sidebar-${id}`, 'data-view': id },
    });

    const projectIds = new Set(projects.map(project => project.id));
    const projectItems = (parentId: string | null): SideNavItem[] => projects
      .filter(project => parentId === null ? !project.parentId || !projectIds.has(project.parentId) : project.parentId === parentId)
      .map(project => {
        const children = projectItems(project.id);
        return {
          id: `project:${project.id}`,
          label: project.name,
          href: viewToRoute('projects', project.id),
          icon: <span className={cn('size-2.5 rounded-full', projectColorClass(project.color))} />,
          children: children.length ? children : undefined,
          attributes: { 'data-testid': `sidebar-project-${project.id}` },
        };
      });

    return [
      {
        items: [
          view('today', t('sidebar.today'), <Sun />, counts.today + counts.overdue),
          view('calendar', t('sidebar.calendar'), <Calendar />),
          view('countdown', t('sidebar.countdown'), <Hourglass />),
          view('summary', t('sidebar.review'), <ChartColumn />),
        ],
      },
      {
        title: t('sidebar.projects'),
        action: onNewProject ? <AddProjectButton onPress={onNewProject} /> : undefined,
        items: [
          { ...view('projects', t('projects.allProjects', { defaultValue: t('sidebar.projects') }), <FolderOpen />), attributes: { 'data-testid': 'sidebar-projects', 'data-view': 'projects' } },
          ...projectItems(null),
        ],
      },
      {
        title: t('sidebar.tags'),
        action: onCreateTag ? (
          <AddTagButton tags={tags} onCreateTag={onCreateTag} onSelectTag={id => onSidebarSelect('tags', undefined, id)} />
        ) : undefined,
        emptyText: t('tags.empty'),
        items: tags.map(tag => ({
          id: `tag:${tag.id}`,
          label: `#${tag.name}`,
          href: viewToRoute('tags', undefined, undefined, tag.id),
          icon: <TagIcon />,
          attributes: { 'data-testid': `sidebar-tag-${tag.id}` },
        })),
      },
    ];
  }, [counts, onCreateTag, onNewProject, onSidebarSelect, projects, t, tags]);

  const activeId = currentProjectId
    ? `project:${currentProjectId}`
    : currentTagId
      ? `tag:${currentTagId}`
      : REVIEW_VIEWS.includes(sidebarView)
        ? 'view:summary'
        : `view:${sidebarView}`;

  const displayName = user.name?.trim() || user.email;
  const accountItems = [
    { id: 'settings', label: t('sidebar.settings'), icon: <Gear /> },
    ...(isAdmin ? [{ id: 'admin', label: t('sidebar.admin'), icon: <ShieldCheck /> }] : []),
    { id: 'logout', label: t('logout', { ns: 'auth' }), icon: <ArrowRightFromSquare />, danger: true },
  ];

  const openCapture = () => window.dispatchEvent(new Event('mindoist:global-capture'));

  return (
    <>
    <a href="#main-content" className="skip-link">{t('skipToMain')}</a>
    <SidebarLayout
      scroll="main"
      mainId="main-content"
      navAttributes={{ 'data-testid': 'sidebar' }}
      menuButtonAttributes={{ 'data-testid': 'menu-toggle' }}
      contentWidth="full"
      brand={Brand}
      sections={sections}
      activeId={activeId}
      breadcrumbs={[{ label: viewTitle }]}
      onNavigate={item => {
        if (item.id.startsWith('view:')) onSidebarSelect(item.id.slice(5) as SidebarView);
        else if (item.id.startsWith('project:')) onSidebarSelect('projects', item.id.slice(8));
        else if (item.id.startsWith('tag:')) onSidebarSelect('tags', undefined, item.id.slice(4));
      }}
      search={(
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start gap-2 text-muted md:w-64"
          aria-label={t('quickAdd.globalCapture')}
          aria-keyshortcuts="Control+K Meta+K"
          data-testid="global-search-trigger"
          onPress={openCapture}
        >
          <Magnifier />
          <span className="flex-1 truncate text-start">{t('quickAdd.searchOrAdd', { defaultValue: t('quickAdd.globalCapture') })}</span>
          <Kbd className="hidden md:inline-flex"><Kbd.Abbr keyValue="ctrl" />K</Kbd>
        </Button>
      )}
      actions={(
        <>
          <Button size="sm" onPress={openCapture} data-testid="global-capture-trigger" aria-label={t('quickAdd.add')}>
            <Plus />
            <span className="hidden sm:inline">{t('quickAdd.add')}</span>
          </Button>
          <SyncCenter />
          <ThemeToggle />
          <UserMenu
            name={displayName}
            detail={user.name ? user.email : undefined}
            initials={initialsOf(displayName)}
            items={accountItems}
            onAction={id => {
              if (id === 'logout') onLogout();
              else onSidebarSelect(id as SidebarView);
            }}
            data-testid="user-menu"
          />
        </>
      )}
    >
      {children}
    </SidebarLayout>
    </>
  );
}

