import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const EVIDENCE_DIR = '../../docs/design/evidence/UI-UX-REDESIGN-2026-07-26';

function uniqueEmail() {
  return `e2e-timeline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
}

// The view switcher is a dropdown (Akiflow-style day counts), so picking a
// view means opening the combobox and choosing an option.
async function selectView(page: Page, label: string) {
  await page.getByTestId('calendar-view-switch').click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

async function expectView(page: Page, label: string) {
  await expect(page.getByTestId('calendar-view-switch')).toHaveText(label);
}

async function register(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await page.locator('input[type="text"]').fill('Timeline E2E User');
  await page.locator('input[type="email"]').fill(uniqueEmail());
  await page.locator('input[type="password"]').nth(0).fill('e2e-password');
  await page.locator('input[type="password"]').nth(1).fill('e2e-password');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByTestId('sidebar')).toBeVisible();
}

async function addTask(page: Page, value: string, title: string) {
  await page.keyboard.press('Control+k');
  await page.getByTestId('global-quick-capture-input').fill(value);
  await page.getByTestId('global-quick-capture-submit').click();
  await expect(page.getByTestId('global-quick-capture')).toBeHidden();
  await expect(page.locator('[data-testid^="task-title-"]').filter({ hasText: title }).first()).toBeVisible();
}

const HOUR_PX = 56;
const FIRST_HOUR = 6;

/** The kit TimeGrid scrolls inside itself and opens at the current time: start every pointer test from 06:00. */
async function scrollGridToTop(page: Page) {
  await page.locator('[data-calendar-engine="kit-time-grid"] [data-date]').first().evaluate(column => {
    let node: HTMLElement | null = column.parentElement;
    while (node && getComputedStyle(node).overflowY !== 'auto') node = node.parentElement;
    if (node) node.scrollTop = 0;
  });
}

function calendarBlock(page: Page, title: string) {
  return page.locator('[data-calendar-kind="block"]').filter({ hasText: title }).first();
}

async function dragCalendarEventBy(page: Page, title: string, minutes: number) {
  const event = calendarBlock(page, title);
  await expect(event).toBeVisible();
  await scrollGridToTop(page);
  const box = await event.boundingBox();
  if (!box) throw new Error('Calendar event has no bounding box');
  const x = box.x + box.width / 2;
  const y = box.y + 8;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 10, { steps: 3 });
  await page.mouse.move(x, y + (minutes / 60) * HOUR_PX, { steps: 8 });
  await page.mouse.up();
}

test('a keyboard-picked slot opens Quick Capture and schedules the task there', async ({ page }) => {
  await register(page);
  await page.goto('/calendar?view=day&date=2026-08-12&plan=0');
  const column = page.getByRole('group', { name: /Enter creates an event/ });
  await column.focus();
  await column.press('Enter');
  await expect(page.getByTestId('global-quick-capture')).toBeVisible();
  await expect(page.getByTestId('command-context')).toContainText(/\d\d:\d\d–\d\d:\d\d/);
  const title = `Keyboard slot ${Date.now()}`;
  await page.getByTestId('global-quick-capture-input').fill(title);
  const saved = page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/time-blocks'));
  await page.getByTestId('global-quick-capture-submit').click();
  expect((await saved).ok()).toBe(true);
  await expect(calendarBlock(page, title)).toBeVisible();
  await page.reload();
  await expect(calendarBlock(page, title)).toBeVisible();
});

test('[CALENDAR-01] week/day timeline deep link is time-based, persistent, and responsive', async ({ page }) => {
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await register(page);
  await addTask(page, 'Design review today 10am p1', 'Design review');
  await addTask(page, 'Write notes today 2pm p3', 'Write notes');
  await page.goto('/calendar?view=week&plan=0');

  await selectView(page, '7 days');
  await expect(page.locator('.mindoist-calendar-grid')).toBeVisible();
  await expect(page.locator('[data-calendar-kind="deadline"]').filter({ hasText: 'Design review' }).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mindoist:calendar:view'))).toBe('timeGridWeek');

  await selectView(page, '1 day');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mindoist:calendar:view'))).toBe('timeGridDay');
  await page.reload();
  await expectView(page, '1 day');

  const viewports = [
    { width: 375, height: 812, view: '1 day' },
    { width: 768, height: 1024, view: '7 days' },
    { width: 1024, height: 768, view: '7 days' },
    { width: 1440, height: 900, view: '7 days' },
  ] as const;

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await selectView(page, viewport.view);
    await page.waitForTimeout(250);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.mindoist-calendar-grid')).toBeVisible();
    await expect(page.locator('[data-calendar-kind="deadline"]').filter({ hasText: 'Design review' }).first()).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(pageErrors).toEqual([]);

    await page.screenshot({
      path: `${EVIDENCE_DIR}/calendar-timeline-${viewport.width}.png`,
      fullPage: true,
    });
  }
});

test('[CALENDAR-02] dragging a calendar task updates and persists its scheduled time', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await page.setViewportSize({ width: 1440, height: 900 });
  await register(page);
  await addTask(page, 'Drag schedule p2', 'Drag schedule');
  const taskTestId = await page
    .getByTestId(/^task-[0-9a-f-]{36}$/)
    .filter({ hasText: 'Drag schedule' })
    .getAttribute('data-testid');
  const taskId = taskTestId?.replace(/^task-/, '');
  if (!taskId) throw new Error('Created task id was not rendered');
  const planned = await page.evaluate(() => {
    const date = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    const prefix = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return { start: `${prefix}T10:00`, end: `${prefix}T11:00` };
  });
  const created = await page.evaluate(async ({ taskId, planned }) => {
    const token = localStorage.getItem('token');
    const response = await fetch('/time-blocks', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        taskId,
        startAt: new Date(planned.start).toISOString(),
        endAt: new Date(planned.end).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        allDay: false,
        source: 'MANUAL',
      }),
    });
    return response.json();
  }, { taskId, planned });
  expect(created.success).toBe(true);
  await page.goto('/calendar?view=week&plan=0');
  const scheduledEvent = calendarBlock(page, 'Drag schedule');
  await expect(scheduledEvent).toBeVisible();
  const initialLabel = await scheduledEvent.getAttribute('aria-label');
  expect(initialLabel).toContain('10:00');

  await dragCalendarEventBy(page, 'Drag schedule', 120);

  await expect.poll(() => calendarBlock(page, 'Drag schedule').getAttribute('aria-label')).toContain('12:00');
  const draggedLabel = await calendarBlock(page, 'Drag schedule').getAttribute('aria-label');

  await page.reload();
  await expectView(page, '7 days');
  await expect(calendarBlock(page, 'Drag schedule')).toHaveAttribute('aria-label', draggedLabel!);
  expect(pageErrors).toEqual([]);
});

test('[CALENDAR-03] a task date range stays continuous across week rows and views', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await page.setViewportSize({ width: 1440, height: 900 });
  await register(page);
  const dates = await page.evaluate(() => {
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    const daysUntilFriday = (5 - cursor.getDay() + 7) % 7;
    cursor.setDate(cursor.getDate() + daysUntilFriday);
    const start = new Date(cursor);
    const due = new Date(cursor);
    due.setDate(due.getDate() + 4);
    const toDateOnly = (date: Date) => {
      const pad = (value: number) => String(value).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };
    return { start: toDateOnly(start), due: toDateOnly(due) };
  });

  const created = await page.evaluate(async ({ start, due }) => {
    const token = localStorage.getItem('token');
    const response = await fetch('/tasks', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Continuous launch range',
        startDate: start,
        deadline: { date: due },
      }),
    });
    return response.json();
  }, dates);
  expect(created.success).toBe(true);

  // Anchor both views to the task's week, even when the next Friday is next week.
  await page.goto(`/calendar?view=month&plan=0&date=${dates.start}`);
  const monthRange = page
    .locator('.mindoist-month-event.is-range')
    .filter({ hasText: 'Continuous launch range' });
  await expect(monthRange.first()).toBeVisible();
  expect(await monthRange.count()).toBeGreaterThanOrEqual(2);
  await expect(monthRange.first()).toHaveAttribute('title', 'Continuous launch range');
  await expect(
    page.locator('.mindoist-month-event.is-deadline').filter({ hasText: 'Continuous launch range' }),
  ).toHaveCount(1);

  await selectView(page, '7 days');
  await expect(
    page.getByRole('button', { name: /^Continuous launch range, .*All day$/ }).first(),
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('[CALENDAR-04] selecting a time range creates a task with persisted planned time', async ({ page }) => {
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await register(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/calendar?view=day&plan=0');
  const dayColumn = page.locator('[data-calendar-engine="kit-time-grid"] [data-date]').first();
  await expect(dayColumn).toBeVisible();
  await scrollGridToTop(page);
  const box = await dayColumn.boundingBox();
  if (!box) throw new Error('Calendar day column has no bounding box');
  const yAt = (hour: number, minute = 0) => box.y + ((hour * 60 + minute - FIRST_HOUR * 60) / 60) * HOUR_PX + 2;
  await page.mouse.move(box.x + box.width / 2, yAt(9));
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, yAt(9, 30), { steps: 4 });
  await page.mouse.move(box.x + box.width / 2, yAt(10, 5), { steps: 4 });
  await page.mouse.up();

  await expect(page.getByTestId('global-quick-capture')).toBeVisible();
  await expect(page.getByTestId('command-context')).toContainText('09:00–10:00');
  await page.screenshot({ path: `${EVIDENCE_DIR}/calendar-inline-create-1440.png`, fullPage: true });
  const input = page.getByTestId('global-quick-capture-input');
  await input.fill('Calendar focus block');
  await input.press('Enter');
  await expect(page.getByTestId('global-quick-capture')).toBeHidden();

  await expect(calendarBlock(page, 'Calendar focus block')).toBeVisible({ timeout: 15_000 });
  await expect(calendarBlock(page, 'Calendar focus block')).toHaveAttribute('aria-label', /09:00 to 10:00/);
  await expect(page.locator('[data-calendar-kind="deadline"]').filter({ hasText: 'Calendar focus block' })).toHaveCount(0);
  await page.reload();
  await expect(calendarBlock(page, 'Calendar focus block')).toBeVisible({ timeout: 15_000 });

  // Opening a task from the calendar must keep the calendar on screen; a
  // /tasks/:id route change would switch the workspace to the All view.
  await calendarBlock(page, 'Calendar focus block').click();
  await expect(page).toHaveURL(/\/calendar\?/);
  await expect(page.locator('.mindoist-calendar-grid')).toBeVisible();
  const plannedTimeEditor = page.getByRole('region', { name: 'Planned time' });
  await expect(plannedTimeEditor).toBeVisible();
  await expect(plannedTimeEditor.getByRole('button', { name: /^Edit.*09:00.*10:00/ })).toBeVisible();

  await page.getByTestId('detail-title-complete').click();
  await expect(page.getByTestId('task-detail')).toHaveCount(0);
  await expect(page).toHaveURL(/\/calendar\?/);
  expect(pageErrors).toEqual([]);
});
