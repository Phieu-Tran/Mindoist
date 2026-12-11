/**
 * A day cell of the open HeroUI (React Aria) calendar, by day of the month.
 * Cells are role="button" with the full localized date as their name and the
 * ISO date in data-calendar-day; days of the neighbouring months are skipped.
 */
export function calendarDay(day: number, root: ParentNode = document): HTMLElement {
  const suffix = `-${String(day).padStart(2, '0')}`;
  const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-calendar-day]'))
    .filter(cell => cell.dataset.calendarDay?.endsWith(suffix) && !cell.hasAttribute('data-outside-month'));
  if (cells.length === 0) throw new Error(`No calendar cell for day ${day}`);
  return cells[0];
}

/** The selected day cell of the open calendar. */
export function selectedCalendarDay(root: ParentNode = document): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-calendar-day][data-selected="true"]');
}
