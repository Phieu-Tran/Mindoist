import { Tabs } from '@heroui/react';
import { ChartColumn, CircleCheck, FileText, TrashBin } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import type { SidebarView } from '@/hooks/useApi';

const TABS = [
  { view: 'summary', key: 'sidebar.summary', Icon: ChartColumn },
  { view: 'completed', key: 'sidebar.completed', Icon: CircleCheck },
  { view: 'notes', key: 'sidebar.notes', Icon: FileText },
  { view: 'trashed', key: 'sidebar.trashed', Icon: TrashBin },
] as const;

interface ReviewTabsProps {
  active: SidebarView;
  onSelect: (view: SidebarView) => void;
}

/** The four review screens (summary, completed, notes, trash) as one row of HeroUI tabs. */
export function ReviewTabs({ active, onSelect }: ReviewTabsProps) {
  const { t } = useTranslation('tasks');
  return (
    <Tabs
      selectedKey={active}
      onSelectionChange={key => { if (key !== active) onSelect(key as SidebarView); }}
      className="mb-6 w-full"
      data-testid="review-tabs"
    >
      {/* From md up the row is as wide as its four tabs and starts at the page edge; stretched across a
          wide page each tab became a 280 px slab. On phones it still fills the width. */}
      <Tabs.ListContainer className="md:w-fit md:max-w-full">
        <Tabs.List aria-label={t('sidebar.review')} className="md:min-w-0!">
          {TABS.map(({ view, key, Icon }) => (
            <Tabs.Tab key={view} id={view} className="gap-2 whitespace-nowrap md:px-5" data-testid={`review-tab-${view}`}>
              <Icon aria-hidden="true" />
              {t(key)}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
    </Tabs>
  );
}
