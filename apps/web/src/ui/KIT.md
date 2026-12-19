# Kit files in this project

Copied from the Observability UI Kit (`E:\Observability UI Kit`), commit `f007be2`, on 2026-12-11; calendar and task pieces updated to kit 0.1.2 (commit `1bf7590`) on 2026-12-12; every copied folder brought up to kit 0.1.9 (commit `fc3836c`) and then 0.1.10 (commit `f9aea33`) on 2026-12-17.
These are your files now: change them freely. To take kit fixes later, diff the kit folders between `f9aea33` and a newer commit
(`git diff f9aea33..HEAD -- src/<folder>` in the kit) and apply what you want. Its CHANGELOG.md says what changed.

Folders:
- `blocks/auth-layout`
- `blocks/chart-card`
- `blocks/data-table`
- `blocks/empty-block`
- `blocks/filter-bar`
- `blocks/footer`
- `blocks/header-menus`
- `blocks/marketing-sections`
- `blocks/navbar`
- `blocks/page-header`
- `blocks/planner-panel`
- `blocks/settings-section`
- `blocks/sidebar-layout`
- `blocks/stats-row`
- `blocks/task-properties`
- `blocks/task-row`
- `composites/_chart`
- `composites/_dom`
- `composites/_i18n`
- `composites/action-bar` (0.1.10: DataTable's floating bulk bar uses it)
- `composites/app-shell`
- `composites/bar-chart`
- `composites/carousel`
- `composites/cell` (0.1.10)
- `composites/choice-cards` (0.1.10: Settings › Appearance)
- `composites/chart-legend`
- `composites/event-calendar`
- `composites/item-card` (0.1.10: Settings › Data)
- `composites/kpi-group` (0.1.10: Summary)
- `composites/number-stepper` (0.1.10: Settings › Productivity)
- `composites/number-value` (0.1.10: Statistic shows its value with it)
- `composites/scroll-spy`
- `composites/shape`
- `composites/side-nav`
- `composites/sparkline`
- `composites/statistic` (0.1.9: the landing page's marketing sections use it)
- `composites/time-grid`
- `composites/trending`
- `composites/widget` (0.1.10: Summary tiles)

## Local changes

- `composites/time-grid`: three extra props so Mindoist can mix kinds of events on one grid:
  `isEventEditable(event)` (only planned blocks and timed deadlines move), `isEventResizable(event)` (only planned blocks
  change length; Shift + arrows is gated too) and `eventAttributes(event)` (adds `data-calendar-kind`, state classes and
  `data-event-id` on each event). `height="fill"` makes the grid fill its parent and scroll inside it. `maxAllDay` caps the all-day row per day with a "+N more" / "Show less" toggle (`timegrid.showLess` message added).
- `composites/event-calendar`: three extra props so the month can fit its card: `trimWeeks` (only the weeks that hold a day of the month: 4, 5 or 6 rows), `rowHeight` (px per week row instead of the fixed 7rem; Mindoist's MonthGrid measures the card and sets it, and derives `maxPerDay` from it) and `compact` (smaller day numbers, padding and gaps). Days outside the month get a faint background and a muted number.
- `blocks/sidebar-layout`: the header's search slot has `min-w-0`, so the search button shrinks on a phone instead of pushing the last header item (the user menu) off the screen.
- `composites/_i18n/messages.ts`: keeps `sidenav.expandItem` / `sidenav.collapseItem` (en, vi) used by the sidebar.
- `blocks/task-row`: extra props `leading` (replaces the checkbox: Mindoist's own checkbox, bulk-select box or restore
  button), `details` (a line under the title for Mindoist's chips: due + countdown, project, tags, priority, repeat,
  subtasks), `titleProps` (`data-testid` on the title), `nativeDraggable` + drag handlers (subtask nesting and calendar
  drop, the app writes the kit drag type itself), `divided` (off inside `.task-list-card`, which draws its own hairlines),
  `inert`, `openLabel` (`null`: the title alone names the open button); vertical padding reads `--task-row-py` so the row density setting still applies.
- `blocks/task-properties`: exports `TaskPropertyRow` (one label | value row in the same grid) so Mindoist's own pickers
  (project, priority, tags, colour, deadline, planned time, duration, repeat) sit in the kit property list.
- `blocks/task-row` (0.1.9 merge): the kit's own bulk select, delete / restore, subtask drag, countdown and colour bar are
  in the file but Mindoist does not turn them on (it passes its own via `leading` / `details`). `leading` wins over the
  kit's start control. The app's `onDragOver` / `onDragLeave` / `onDrop` are chained after the kit's subtask-drop
  handling instead of being replaced by it; `nativeDraggable={false}` still writes `draggable="false"`.
- `blocks/stats-row`, `composites/side-nav`: an `attributes` prop (`data-*` on the card / the row's link) for test ids.
- `composites/kpi-group`: a KPI's `attributes` (`data-*` on its cell) for test ids.
- `composites/number-stepper`: `inputProps` (`data-*` on the input) for test ids.
- `composites/choice-cards`: `layout="tile"` keeps its columns on phones (up to 3 per row) instead of one card per row.
