# Kit files in this project

Copied from the Observability UI Kit (`E:\Observability UI Kit`), commit `f007be2`, on 2026-12-11; calendar and task pieces updated to kit 0.1.2 (commit `1bf7590`) on 2026-12-12.
These are your files now: change them freely. To take kit fixes later, diff the kit folders between `1bf7590` and a newer commit
(`git diff 1bf7590..HEAD -- src/<folder>` in the kit) and apply what you want. Its CHANGELOG.md says what changed.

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
- `composites/app-shell`
- `composites/bar-chart`
- `composites/carousel`
- `composites/chart-legend`
- `composites/event-calendar`
- `composites/scroll-spy`
- `composites/shape`
- `composites/side-nav`
- `composites/sparkline`
- `composites/time-grid`
- `composites/trending`

## Local changes

- `composites/time-grid`: three extra props so Mindoist can mix kinds of events on one grid:
  `isEventEditable(event)` (only planned blocks and timed deadlines move), `isEventResizable(event)` (only planned blocks
  change length; Shift + arrows is gated too) and `eventAttributes(event)` (adds `data-calendar-kind`, state classes and
  `data-event-id` on each event). `height="fill"` makes the grid fill its parent and scroll inside it. `maxAllDay` caps the all-day row per day with a "+N more" / "Show less" toggle (`timegrid.showLess` message added).
- `composites/_i18n/messages.ts`: keeps `sidenav.expandItem` / `sidenav.collapseItem` (en, vi) used by the sidebar.
- `blocks/task-row`: extra props `leading` (replaces the checkbox: Mindoist's own checkbox, bulk-select box or restore
  button), `details` (a line under the title for Mindoist's chips: due + countdown, project, tags, priority, repeat,
  subtasks), `titleProps` (`data-testid` on the title), `nativeDraggable` + drag handlers (subtask nesting and calendar
  drop, the app writes the kit drag type itself), `divided` (off inside `.task-list-card`, which draws its own hairlines),
  `inert`, `openLabel` (`null`: the title alone names the open button); vertical padding reads `--task-row-py` so the row density setting still applies.
- `blocks/task-properties`: exports `TaskPropertyRow` (one label | value row in the same grid) so Mindoist's own pickers
  (project, priority, tags, colour, deadline, planned time, duration, repeat) sit in the kit property list.
