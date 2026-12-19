import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Avatar,
  Button,
  Card,
  Description,
  FieldError,
  Form,
  Input,
  Label,
  Separator,
  Tabs,
  TextField,
} from '@heroui/react';
import { ArrowDownToLine, ArrowUpFromLine } from '@gravity-ui/icons';
import { SettingRow, SettingsSection } from '@/ui/blocks/settings-section/component';
import { RadioCardGroup } from '@/ui/composites/choice-cards/component';
import { ItemCard, ItemCardGroup } from '@/ui/composites/item-card/component';
import { NumberStepper } from '@/ui/composites/number-stepper/component';
import { ThemeToggle } from './ThemeToggle';
import { applyDensity, storedDensity, type Density } from './DensityToggle';
import { GoogleConnectButton } from './GoogleConnectButton';
import { GoogleDriveBackup } from './GoogleDriveBackup';
import { TelegramConnectCard } from '@/features/telegram/TelegramConnectCard';
import { ObsidianSettingsCard } from './ObsidianSettingsCard';
import { useWide } from '@/hooks/useWide';
import {
  getPushNotificationStatus,
  subscribeToPushNotifications,
  supportsPushNotifications,
  unsubscribeFromPushNotifications,
  type PushNotificationStatus,
} from '@/lib/push-notifications';
import type { User } from '@mindoist/shared/types';
import type { ObsidianSettings } from '@/lib/obsidian-settings';

export type SettingsCategory = 'account' | 'appearance' | 'integrations' | 'google' | 'data' | 'productivity' | 'about';

const CATEGORIES: SettingsCategory[] = ['account', 'appearance', 'integrations', 'google', 'data', 'productivity', 'about'];

interface Props {
  user: User | null;
  gcalConnected: boolean;
  onConnectGoogle: () => void;
  onSetPassword: (password: string) => Promise<string | null>;
  onGoToImport: () => void;
  onGoToExport: () => void;
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
  onUpdatePomodoroDurations: (work: number, brk: number) => Promise<void>;
  workHoursPerDay: number;
  onUpdateWorkHoursPerDay: (hours: number) => Promise<void>;
  obsidianSettings: ObsidianSettings;
  onSaveObsidianSettings: (settings: ObsidianSettings) => void;
  initialCategory?: SettingsCategory;
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AccountPanel({ user, onSetPassword }: Pick<Props, 'user' | 'onSetPassword'>) {
  const { t } = useTranslation('tasks');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const displayName = user?.name?.trim() || user?.email || '—';

  const reset = () => { setError(null); setSaved(false); };
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    reset();
    if (password.length < 6) { setError(t('settingsPage.passwordMinError')); return; }
    if (password !== confirm) { setError(t('settingsPage.passwordMismatch')); return; }
    setSaving(true);
    try {
      const failure = await onSetPassword(password);
      if (failure) { setError(failure); return; }
      setPassword('');
      setConfirm('');
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-testid="settings-panel-account">
      <SettingsSection title={t('settingsPage.profile')} description={t('settingsPage.accountHint')}>
        <div className="flex items-center gap-4">
          <Avatar size="lg">
            <Avatar.Fallback>{initialsOf(displayName)}</Avatar.Fallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name || '—'}</p>
            <p className="truncate text-sm text-muted">{user?.email || '—'}</p>
          </div>
        </div>
      </SettingsSection>
      <Separator />
      <Form onSubmit={handleSubmit} data-testid="settings-password-form">
        {/* First child of the form, so the kit's first:pt-0 would press it against the separator. */}
        <SettingsSection
          className="first:pt-6"
          title={t('settingsPage.password')}
          description={t('settingsPage.passwordHint')}
          footer={(
            <Button type="submit" isPending={saving} data-testid="settings-password-save-btn">
              {t('settingsPage.savePassword')}
            </Button>
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField type="password" value={password} onChange={value => { setPassword(value); reset(); }} autoComplete="new-password">
              <Label>{t('settingsPage.newPassword')}</Label>
              <Input data-testid="settings-password-input" />
            </TextField>
            <TextField type="password" value={confirm} onChange={value => { setConfirm(value); reset(); }} autoComplete="new-password">
              <Label>{t('settingsPage.confirmPassword')}</Label>
              <Input data-testid="settings-password-confirm-input" />
            </TextField>
          </div>
          {error && <p role="alert" className="text-sm font-medium text-danger" data-testid="settings-password-error">{error}</p>}
          {saved && <p role="status" className="text-sm text-success" data-testid="settings-password-success">{t('settingsPage.passwordSaved')}</p>}
        </SettingsSection>
      </Form>
    </div>
  );
}

/** Three task rows drawn at the spacing of a density setting: the picture on its choice card. */
function DensityGlyph({ density }: { density: Density }) {
  const gap = density === 'compact' ? 'gap-[2px]' : density === 'cozy' ? 'gap-[4px]' : 'gap-[6px]';
  return (
    <span className={`flex w-5 flex-col ${gap}`} aria-hidden>
      {[0, 1, 2].map(i => <span key={i} className="h-[2px] rounded-full bg-current" />)}
    </span>
  );
}

function AppearancePanel() {
  const { t, i18n } = useTranslation('tasks');
  const [density, setDensity] = useState<Density>(storedDensity);
  const language = i18n.language?.toLowerCase().startsWith('vi') ? 'vi' : 'en';

  return (
    <div data-testid="settings-panel-appearance">
      <SettingsSection title={t('settingsPage.theme')} description={t('settingsPage.themeHint')}>
        <ThemeToggle variant="segmented" />
      </SettingsSection>
      <Separator />
      <SettingsSection title={t('settingsPage.language')} description={t('settingsPage.languageHint')}>
        <RadioCardGroup
          aria-label={t('settingsPage.language')}
          columns={2}
          value={language}
          onChange={next => {
            if (next === 'en' || next === 'vi') void i18n.changeLanguage(next);
          }}
          options={[
            { id: 'vi', title: t('language.vi', { ns: 'common' }) },
            { id: 'en', title: t('language.en', { ns: 'common' }) },
          ]}
          data-testid="language-switcher"
        />
      </SettingsSection>
      <Separator />
      <SettingsSection title={t('settingsPage.density')} description={t('settingsPage.densityHint')}>
        <RadioCardGroup
          aria-label={t('settingsPage.density')}
          columns={3}
          layout="tile"
          value={density}
          onChange={next => {
            if (next === 'compact' || next === 'cozy' || next === 'comfortable') {
              setDensity(next);
              applyDensity(next);
            }
          }}
          options={(['compact', 'cozy', 'comfortable'] as const).map(id => ({
            id,
            title: t(`settingsPage.density${id[0].toUpperCase()}${id.slice(1)}`),
            description: t(`settingsPage.density${id[0].toUpperCase()}${id.slice(1)}Hint`),
            icon: <DensityGlyph density={id} />,
          }))}
          data-testid="density-toggle"
        />
      </SettingsSection>
    </div>
  );
}

function ProductivityPanel({
  pomodoroWorkMinutes, pomodoroBreakMinutes, onUpdatePomodoroDurations, workHoursPerDay, onUpdateWorkHoursPerDay,
}: Pick<Props, 'pomodoroWorkMinutes' | 'pomodoroBreakMinutes' | 'onUpdatePomodoroDurations' | 'workHoursPerDay' | 'onUpdateWorkHoursPerDay'>) {
  const { t } = useTranslation('tasks');
  const { t: tc } = useTranslation('common');
  const [work, setWork] = useState(pomodoroWorkMinutes);
  const [brk, setBrk] = useState(pomodoroBreakMinutes);
  const [hours, setHours] = useState(workHoursPerDay);
  const [savingPomodoro, setSavingPomodoro] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [status, setStatus] = useState<PushNotificationStatus>(() => (supportsPushNotifications() ? 'default' : 'unsupported'));
  const [busy, setBusy] = useState(false);
  const [notificationError, setNotificationError] = useState<string | null>(null);

  useEffect(() => {
    if (!supportsPushNotifications()) return;
    let cancelled = false;
    getPushNotificationStatus()
      .then(next => { if (!cancelled) setStatus(next); })
      .catch(() => { if (!cancelled) setStatus('unsupported'); });
    return () => { cancelled = true; };
  }, []);

  const toggleNotifications = async (on: boolean) => {
    setBusy(true);
    setNotificationError(null);
    try {
      if (on) await subscribeToPushNotifications();
      else await unsubscribeFromPushNotifications();
      setStatus(await getPushNotificationStatus());
    } catch (err) {
      setStatus(await getPushNotificationStatus().catch((): PushNotificationStatus => 'unsupported'));
      setNotificationError(err instanceof Error ? err.message : t('settingsPage.notificationsError'));
    } finally {
      setBusy(false);
    }
  };

  const clamp = (value: number, min: number, max: number, fallback: number) => (Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback);
  const pomodoroDirty = work !== pomodoroWorkMinutes || brk !== pomodoroBreakMinutes;
  const hoursDirty = hours !== workHoursPerDay;

  return (
    <div data-testid="settings-panel-productivity">
      <SettingsSection title={t('settingsPage.notificationsSection')} description={t('settingsPage.notificationsHint')}>
        <SettingRow
          label={t('settingsPage.notifications')}
          description={status === 'unsupported'
            ? t('settingsPage.notificationsUnsupported')
            : status === 'denied'
              ? t('settingsPage.notificationsDenied')
              : undefined}
          isSelected={status === 'subscribed'}
          isDisabled={busy || status === 'unsupported' || status === 'denied'}
          onChange={on => { void toggleNotifications(on); }}
          data-testid="notifications-toggle"
        />
        {notificationError && <p role="alert" className="text-sm font-medium text-danger" data-testid="notifications-error">{notificationError}</p>}
      </SettingsSection>
      <Separator />
      <SettingsSection
        title="Pomodoro"
        description={t('settingsPage.pomodoroHint')}
        footer={pomodoroDirty ? (
          <Button
            isPending={savingPomodoro}
            data-testid="pomodoro-save-btn"
            onPress={async () => {
              const nextWork = clamp(work, 1, 120, 25);
              const nextBreak = clamp(brk, 1, 60, 5);
              setSavingPomodoro(true);
              try {
                await onUpdatePomodoroDurations(nextWork, nextBreak);
                setWork(nextWork);
                setBrk(nextBreak);
              } finally {
                setSavingPomodoro(false);
              }
            }}
          >
            {tc('save')}
          </Button>
        ) : undefined}
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <NumberStepper
            label={t('settingsPage.pomodoroWorkMinutes')}
            description={t('settingsPage.pomodoroWorkMinutesHint')}
            unit={t('settingsPage.minutesUnit')}
            value={work}
            onChange={setWork}
            minValue={1}
            maxValue={120}
            size="sm"
            inputProps={{ 'data-testid': 'pomodoro-work-input' }}
          />
          <NumberStepper
            label={t('settingsPage.pomodoroBreakMinutes')}
            description={t('settingsPage.pomodoroBreakMinutesHint')}
            unit={t('settingsPage.minutesUnit')}
            value={brk}
            onChange={setBrk}
            minValue={1}
            maxValue={60}
            size="sm"
            inputProps={{ 'data-testid': 'pomodoro-break-input' }}
          />
        </div>
      </SettingsSection>
      <Separator />
      <SettingsSection
        title={t('settingsPage.workHoursPerDay')}
        description={t('settingsPage.workHoursHint')}
        footer={hoursDirty ? (
          <Button
            isPending={savingHours}
            data-testid="work-hours-save-btn"
            onPress={async () => {
              const next = clamp(hours, 1, 24, 8);
              setSavingHours(true);
              try {
                await onUpdateWorkHoursPerDay(next);
                setHours(next);
              } finally {
                setSavingHours(false);
              }
            }}
          >
            {tc('save')}
          </Button>
        ) : undefined}
      >
        <NumberStepper
          label={t('settingsPage.workHoursPerDay')}
          description={t('settingsPage.workHoursPerDayHint')}
          unit={t('settingsPage.hoursUnit')}
          value={hours}
          onChange={setHours}
          minValue={1}
          maxValue={24}
          size="sm"
          inputProps={{ 'data-testid': 'work-hours-input' }}
        />
      </SettingsSection>
    </div>
  );
}

export function SettingsPage({
  user, gcalConnected, onConnectGoogle, onSetPassword, onGoToImport, onGoToExport,
  pomodoroWorkMinutes, pomodoroBreakMinutes, onUpdatePomodoroDurations,
  workHoursPerDay, onUpdateWorkHoursPerDay,
  obsidianSettings, onSaveObsidianSettings, initialCategory = 'account',
}: Props) {
  const { t } = useTranslation('tasks');
  const { t: tc } = useTranslation('common');
  const wide = useWide();
  const [category, setCategory] = useState<SettingsCategory>(initialCategory);

  useEffect(() => { setCategory(initialCategory); }, [initialCategory]);

  const labels: Record<SettingsCategory, string> = {
    account: t('settingsPage.account'),
    appearance: t('settingsPage.appearance'),
    integrations: t('settingsPage.integrations'),
    google: t('settingsPage.google'),
    data: t('settingsPage.data'),
    productivity: t('settingsPage.productivity'),
    about: t('settingsPage.about'),
  };

  return (
    <Card>
      <Card.Content>
        {/* Vertical rail on desktop; a horizontal, scrolling tab row on phones (kit Settings pattern). */}
        <Tabs
          selectedKey={category}
          onSelectionChange={key => setCategory(key as SettingsCategory)}
          orientation={wide ? 'vertical' : 'horizontal'}
          className="flex min-w-0 flex-col gap-6 md:flex-row"
        >
          {/* The rail is as tall as its tabs, and each tab fills it with its label at the start, like a menu. */}
          <Tabs.ListContainer className="min-w-0 md:w-48 md:shrink-0 md:self-start">
            <Tabs.List aria-label={t('settingsPage.title')} className="md:w-full">
              {CATEGORIES.map(id => (
                <Tabs.Tab key={id} id={id} data-testid={`settings-tab-${id}`} className="md:justify-start md:text-start">
                  {labels[id]}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>

          <Tabs.Panel id="account" className="min-w-0 flex-1">
            <AccountPanel user={user} onSetPassword={onSetPassword} />
          </Tabs.Panel>

          <Tabs.Panel id="appearance" className="min-w-0 flex-1">
            <AppearancePanel />
          </Tabs.Panel>

          <Tabs.Panel id="integrations" className="min-w-0 flex-1">
            <div data-testid="settings-panel-integrations" className="flex flex-col gap-4">
              <div>
                <h2 className="font-semibold">{labels.integrations}</h2>
                <p className="text-sm text-muted">{t('settingsPage.integrationsHint')}</p>
              </div>
              <ObsidianSettingsCard settings={obsidianSettings} onSave={onSaveObsidianSettings} />
              <TelegramConnectCard />
            </div>
          </Tabs.Panel>

          <Tabs.Panel id="google" className="min-w-0 flex-1">
            <div data-testid="settings-panel-google">
              <SettingsSection title={t('settingsPage.googleCalendar')} description={t('settingsPage.googleCalendarHint')}>
                {/* A real button here: the header-sized ghost link read as a caption next to Drive's primary button. */}
                <div><GoogleConnectButton className="h-9 rounded-full bg-default px-3.5 text-sm font-medium text-foreground hover:bg-default-hover" /></div>
              </SettingsSection>
              <Separator />
              <SettingsSection title="Google Drive" description={t('settingsPage.googleDriveHint')}>
                <GoogleDriveBackup gcalConnected={gcalConnected} onConnectGoogle={onConnectGoogle} />
              </SettingsSection>
            </div>
          </Tabs.Panel>

          <Tabs.Panel id="data" className="min-w-0 flex-1">
            <div data-testid="settings-panel-data" className="flex flex-col gap-4">
              <div>
                <h2 className="font-semibold">{labels.data}</h2>
                <p className="text-sm text-muted">{t('settingsPage.dataHint')}</p>
              </div>
              <ItemCardGroup aria-label={labels.data}>
                <ItemCard
                  icon={<ArrowDownToLine />}
                  title={t('settingsPage.importTitle')}
                  description={t('settingsPage.importHint')}
                  action={<Button size="sm" variant="secondary" onPress={onGoToImport} data-testid="settings-go-to-import">{t('sidebar.import')}</Button>}
                />
                <ItemCard
                  icon={<ArrowUpFromLine />}
                  title={t('settingsPage.exportTitle')}
                  description={t('settingsPage.exportHint')}
                  action={<Button size="sm" variant="secondary" onPress={onGoToExport} data-testid="settings-go-to-export">{t('sidebar.export')}</Button>}
                />
              </ItemCardGroup>
            </div>
          </Tabs.Panel>

          <Tabs.Panel id="productivity" className="min-w-0 flex-1">
            <ProductivityPanel
              pomodoroWorkMinutes={pomodoroWorkMinutes}
              pomodoroBreakMinutes={pomodoroBreakMinutes}
              onUpdatePomodoroDurations={onUpdatePomodoroDurations}
              workHoursPerDay={workHoursPerDay}
              onUpdateWorkHoursPerDay={onUpdateWorkHoursPerDay}
            />
          </Tabs.Panel>

          <Tabs.Panel id="about" className="min-w-0 flex-1">
            <div data-testid="settings-panel-about">
              <SettingsSection title={tc('app.title')} description={tc('app.description')}>
                <p className="text-sm text-muted">Built with HeroUI v3 and the Observability UI Kit.</p>
              </SettingsSection>
            </div>
          </Tabs.Panel>
        </Tabs>
      </Card.Content>
    </Card>
  );
}
