# Changelog

Notable changes to Mindoist, grouped by date. This project doesn't cut versioned releases yet — entries are dated instead.

## 2026-12-19 (Month view fits the screen; a pass over the whole web app)

### Changed
- Calendar month view fits its card: the weeks share the height, so the whole month shows without scrolling on a laptop and fills the card on a large screen. Only the weeks that hold a day of the month are drawn (4, 5 or 6 rows), day numbers and chips are smaller, days of the neighbouring months are greyed, and a day shows as many lines as its row has room for before "+N more".
- The calendar header is one row: the period on the left, the views and buttons on the right. The how-to line moved next to the colour key under the calendar.
- Sync status moved into the top bar: a small icon while everything is saved, a labelled pill when offline, syncing, waiting or failing. Its panel closes on Escape or a click outside.
- Summary's month grid starts on Monday, like the Calendar page and the weekly review, and no longer ends with a row of next month's days.
- The Review tabs (Summary, Completed, Notes, Trash) are as wide as their labels and start at the same edge on all four screens.
- Countdown has a normal page header with its button, and a countdown without a colour or picture is a white card like the others.
- Notes: "New note" sits in the header, the pane beside the list says "Select a note to read or edit it", and the editor uses the free width.
- Settings: the section list is left-aligned and only as tall as its items; the Google Calendar connect button is a real button; Google Drive has its own description and a smaller connect block.

### Fixed
- The floating "Synced" pill covered the Save button at the bottom of the task panel.
- Checkboxes in the task panel (title, sub-tasks, checklist) were white on white; they have a visible ring now.
- The password fields in Settings › Account touched the divider above them.
- An empty list (for example an empty Trash) drew a stray line under its empty message.

## 2026-12-17 (Kit 0.1.10: floating bulk bar, Settings cards, Summary numbers)

### Changed
- When tasks are picked, their actions (Select visible, Complete, Delete) float at the bottom of the screen, so they stay in reach on a long list; Escape or × clears the selection.
- Settings › Appearance: theme, language and row density are picked from cards; the density cards show how far apart the rows sit.
- Settings › Productivity: Pomodoro lengths and work hours per day have round − and + buttons.
- Settings › Data: import and export are two cards, each with its own button.
- Summary: the five numbers sit on one strip and roll to their new value when the range or project changes; completed reads "x / total", overdue turns red when there is any, and the period has a small trend line. The charts and "Planned vs actual" are dashboard tiles; "Planned vs actual" shows a loading placeholder and a Retry button when it cannot load.

## 2026-12-12 (Open tabs pick up new deploys)

### Fixed
- A tab left open kept running the old build after a deploy until it was hard-reloaded. The app now checks for a new version every 30 minutes and whenever the tab comes back into view, and switches to it on the next screen change or when the tab is in the background, so nothing being typed is lost.

## 2026-12-12 (Calendar page like the kit)

### Changed
- The calendar page follows the kit's calendar page: the period is the page title (with a one-line hint), and one row holds the views (Month, Week, 5 days, 3 days, Day), previous / Today / next, Plan and "New task". The calendar is one flat card; the colour key sits under it.
- The planning column moved to the right of the calendar (fixed width, with a close button); the day's capacity card sits under the planner. Planner items read "due Dec 8, 2026 · 30 min".
- Month view shows timed blocks and deadlines too, with their start time in front of the title; a task planned that day shows once.
- The week and day grids use the kit's size (48 px an hour, so a working day fits on one screen) and open on the hour before now; the all-day row shows two items per day with "+N more" to open the rest, and month days show three like the kit.

### Fixed
- Dragging a deadline with a time to another day in month view kept the date but dropped the time.

## 2026-12-12 (Kit 0.1.2: calendar, task rows, task panel)

### Changed
- Day, 3-day, work-week and week views are the kit's time grid: drag a planned block to move it (also to another day), drag its bottom edge to change its length, drag a timed deadline to move it, or use the arrow keys (Shift + Up/Down changes the length). Drag across empty time, double-click it, or press Enter on a day column to plan a new task: Quick Capture opens with the chosen day and time shown, so the task is typed in the same box as everywhere else.
- Month view: drag a deadline or an all-day block to another day; double-click a day or use its "+" to add an all-day task.
- The planning panel is the kit's planner: search, Today / Overdue / Backlog groups by project, and a Schedule button that books the task into the next free slot today (its estimate, or 30 minutes). Tasks can still be dragged from the panel or a task list onto the calendar.

- Task lists use the kit's task row: click anywhere on a row to open the task, the title underlines on hover; chips, bulk select, restore, dragging and the row density setting work as before.
- The task panel lists its properties as label | value rows (Project, Priority, Tags, Colour, Deadline, Planned time, Duration, Repeat); repeat shows its current rule instead of an icon alone, and empty tags and colour read "None".

### Removed
- The calendar's own inline "new scheduled task" form (with project and colour pickers); Quick Capture takes its place.

## 2026-12-12 (My Day)

### Changed
- Task lists follow the kit's task list: each group (Overdue, Today, Anytime…) is a card with rows divided by a hairline, the selected task is tinted with the accent, and due, project, priority and tag labels are 12 px pills.
- My Day: the countdowns are three separate cards (no frame around them), and the inbox note is an info banner with a "Process inbox" button.

## 2026-12-11 (UI kit)

### Changed
- The web app is now built from the Observability UI Kit on HeroUI v3's default theme. Colours, surfaces, corners, type (Inter) and controls follow HeroUI; the separate Classic look and the "UI kit" switch in Settings are gone, and so is the accent colour picker. Light, dark and system themes and the three row densities stay.
- New app frame: a folding sidebar (My Day, Calendar, Countdown, Review, then Projects with their sub-projects, then Tags), and a header with search / quick add (Ctrl+K), "Add task", the theme switch and an account menu. Settings and the Admin Console moved into the account menu. On phones the sidebar opens as a drawer from the menu button; the bottom bar is gone.
- Every page starts with the same page header (title, description, actions).
- Settings: one card with a vertical list of sections (a scrolling row on phones). Each group shows what it changes next to its controls; numbers use steppers; theme, language and density are segmented switches.
- Sign in and sign up: centred card with Google first, language and theme in the corner.
- Review: headline numbers as cards (completed highlighted), and the completion trend, tasks by priority and tasks by project as charts you can read as a table. The period (week, month, year) and project filter sit in the page header.
- Admin Console: tabs under the page header; users and the audit log are sortable, paginated tables, users can be searched.
- Projects overview shows project cards; a project page has "New sub-project" (it used to be a "+" on each sidebar row). Dragging a project onto another in the sidebar to nest it is no longer available.
- Public pages: new landing page sections, site header and footer; Privacy and Terms have an "On this page" rail.
- Icons come from one set (Gravity UI) everywhere.
- Calendar: the month view is the kit's month grid (six weeks, today circled, events as slim pills, "+N more" opens the rest of the day). Double-click or Enter on a day still adds an all-day task, and tasks and deadlines can still be dropped onto a day. The calendar, its toolbar and the planning panel sit on card surfaces with HeroUI buttons; the phone Plan / Calendar switch is a segmented control.
- Project page: the header is the standard page header (rename in place, calendar sync, Board / List, new sub-project, add column, delete); board columns and cards, and the list, are card surfaces.
- Countdown, Notes, Import, the task panel, the new-project dialog and Quick Capture use the same surfaces, empty states and error banners as the rest of the app.

### Fixed
- Menus and pickers opened from the task panel (More actions, dates, selects) could appear without a background when the HeroUI kit was on.
- Confirmation dialogs put focus on their first button again when they open.

### Validation
- 385 web unit tests pass; the design checks now enforce the kit's rules (HeroUI colour names only, HeroUI radius scale, one icon set). End-to-end specs that photographed the previous design were removed; the functional ones were updated for the new frame. Checked by eye in a local build with sample data: My Day, task panel, Quick Capture, Calendar, projects, Review, Settings, Admin, Countdown, Notes, Import, Export, sign in and the landing page.

## 2026-12-06 (loading)

### Changed
- The app opens on what you saw last time instead of a blank "Loading". Your profile and the lists of the first screen (tasks, projects, tags, counts, countdowns, settings) are kept on this device; a page load draws them at once and replaces them when the server answers. The server is still asked every time, so a change made elsewhere shows up as soon as its answer arrives. A link that opens one task or tag still waits for that answer, so it never opens on out-of-date fields. Signing out removes everything kept on the device.
- The page no longer waits for the "who am I" request before asking for tasks. The two used to run one after the other.
- The API keeps its database connection open for two minutes between requests instead of five seconds. Nearly every request after a short pause used to open a new one first.

### Fixed
- Opening the app more than an hour after the last visit could show the login page to someone who was still signed in. The access token had expired and was renewed correctly, but the answer that came back with the renewed token was thrown away.
- After an hour away, every request of a page load was sent once with the expired token only to be refused, then sent again after the token was renewed. The token is now renewed first, once, and each request goes out once.

### Validation
- New unit tests for the cached profile, token renewal and the saved lists (14 tests). Checked in a real browser against a local build with sample data and every API answer delayed by 3 seconds: the first row appeared after 6.3 s on a first visit, 0.17 s on the next visit, and 0.14 s with an expired token; a task renamed on the server replaced the saved one when the answer arrived; a link straight to a task created after the last save opened it once the server had answered; signing out left nothing stored.
- Measured in production before the change, from a request that runs one database query: about 150 ms while everything is warm, 0.4-1.2 s after 7 seconds without a request.

## 2026-12-06 (interface)

### Changed
- Task rows are quieter. A late task says so once ("3 days overdue" instead of "Overdue · 3 days 11 hours overdue"), and drops the hours once it is a day or more late. When a task is due and which project it belongs to are plain text now; only tags, priority and repeat keep a filled pill. A task's colour is a slim bar at the left edge of its row instead of a tint across the whole row.
- My Day: the page title comes first, then the countdown strip, the inbox note and the list. "Process inbox" is a plain text button rather than a filled one. On every task list the content stops at about 920 px wide instead of stretching across the window.
- Task panel: the property row (project, tags, priority, colour, estimate, repeat) uses 12 px text in slightly taller controls (it was 10.5 px), and a chosen colour shows as its dot alone. Sub-tasks, the checklist and reminders show only their "add" line while they are empty; the titled card comes back once there is something in it.
- Vietnamese: the last English labels in the task panel are translated (Due day → Ngày hạn, Timeline → Khoảng ngày, Deadline → Hạn chót, Giờ Deadline → Giờ hạn).

### Fixed
- Task lists sit in the middle of the window. After the width limit above they were pinned to the left, which left the right half of a wide monitor empty. Opening a task still slides the list over to make room for the panel.

### Validation
- Unit tests updated for the colour bar and a new one for the single overdue label. Checked by eye in both UI kits on a local build with sample data (My Day, and the task panel with and without colour, tag and priority).
## 2026-12-06

### Changed
- The app gets its data much faster. The API used to run in the region nearest the visitor while the database sits in Mumbai, so every database query crossed regions (about 235 ms each) and the ten or so requests of an app start queued behind one another. The web app now asks for the API to run next to the database (`VITE_API_REGION`, set to `ap-south-1` on staging and production); a query then takes about 5 ms. Without the variable nothing changes.
- The browser remembers the API's cross-origin permission for up to a day. It used to ask again after 5 seconds, which added an extra round trip to most API calls.
- Scripts, styles and fonts are cached by the browser for good (their file names change whenever their content does). They used to be re-checked with the server after four hours.

### Validation
- Measured against production before the change. In the browser, opening My Day: `/auth/me` 1.9 s, then nine data requests of 2.3–4.4 s each, the last one done 6.7 s after the page opened. Eight parallel requests of one query each: 1.9–3.2 s in the default region, 0.25–0.6 s when run in `ap-south-1`.

## 2026-11-18

### Security
- The database tables can no longer be read or changed through Supabase's built-in Data API. Row-level security was off on every table, so anyone holding the project's public anon key could read accounts (password hashes, Google refresh tokens) and every user's tasks. Mindoist never used that API — the app talks only to its own API — so nothing in the app changes. A CI check now fails if a new table is added without row-level security.

### Fixed
- Opening a task no longer swaps the list behind it. On My Day, a project or a tag, clicking a task switched the page to All tasks — different order, no Today group — and it stayed there after closing the panel. The list now stays put, also after a reload; only a shared `/tasks/…` link opened on its own shows All tasks.
- Opening, closing and completing tasks is smoother. Opening a task used to freeze the page for about 0.3 s (about 3 s on a slow phone or laptop), mostly from drawing the other list; it now takes about 0.06 s (0.3 s on the slow machine). Selecting or ticking one task no longer redraws every row, so completing a task in a long list no longer stutters.

### Validation
- Measured on a production build with 200 tasks, before → after, worst delay from the click to the next frame: open a task 336 → 56 ms (4× slower CPU: 2,912 → 296 ms); close 184 → 40 ms; open from a 200-task list 208 → 72 ms; completing a task left no long frames (4× slower CPU: 594 → 208 ms).
- New e2e check: a task opened on My Day keeps My Day behind the panel, after a reload too, and Back returns to My Day. It fails on the previous code.

## 2026-11-16 (evening)

### Changed
- Sidebar footer: Settings stays a row; Connect Google, accent colour, light/dark, language and Logout are one strip of icon buttons under it. Six full-width rows became two, so projects and tags get the space. Each icon shows what it does on hover and to screen readers, and all of them are still in Settings.

### Fixed
- Phone and tablet: the slide-out menu starts below the top bar. It used to slide under it, hiding the logo and cutting the top of the Add task button.

## 2026-11-16 (later)

### Changed
- Calendar: one top bar instead of two rows. The planning-panel toggle, previous/next, Today, the period, the priority key and the view switch share a single line, so the grid starts about 55 px higher. The key is plain text with a dot rather than a row of pills, and drops to its own line on narrow windows.
- Calendar opens scrolled to the current time instead of 06:00, and the red “now” line moves with the clock (it used to stay where it was when the page opened).
- Calendar: a full week fits beside the planning panel at 1440 px. Sunday used to be off-screen until you scrolled sideways.
- Calendar: a task is drawn once per day. A deadline that falls inside the task's own planned block, or an untimed deadline on a day the task is already blocked, is no longer drawn a second time on top of the block. A deadline outside the block still gets its own marker.
- Calendar: short blocks (under 30 minutes) show the title with the start time beside it, and side-by-side blocks keep the title and drop the end time. Before, a 15-minute block showed only its time range and narrow blocks wrapped the time over three lines.
- My Day lists Overdue, then Today, then Anytime. The sidebar badge counts today plus overdue, matching what the page asks you to deal with.
- My Day: the countdown strip is one compact line per countdown (about 55 px instead of 120 px), so today's tasks start higher.
- Dates read as dates: “Thu, Nov 19” in task rows and “Tomorrow · Tue, Nov 17” as a group heading, instead of `2026-11-19` and `19/11/2026`.
- Task rows are quieter. A row still carries its project colour, but as a faint wash instead of a pastel band, so a long list no longer reads as stripes; the same goes for the rows in the calendar's planning panel. Time blocks on the calendar keep their full colour.
- The daily planner's permanent hint line is gone from view (screen readers still get it).

### Fixed
- Next 7 Days is in date order, and tasks within a day are in time order. Days appeared in whatever order the server returned them (for example the 18th before the 17th).
- A task with a time that already passed today is marked overdue in red. Its chip stayed blue while its own countdown said “3h overdue”.
- “Process inbox” on My Day counts and walks through inbox tasks only — no project, no date. It counted every open task (“18 inbox items” with 3 in the inbox) and stepped through tasks that were already planned.
- Review › Summary: Overdue counts every open task past its deadline. It only counted deadlines inside the selected period, so it showed 0 on a Monday while last week's late tasks were still open.
- Phone: the Plan / Calendar switch is always visible. It sat inside the calendar, which is hidden while the planner is open, so from the planner there was no way back to the calendar.
- Task panel: Complete and Save stay pinned to the bottom. On a long task they were below the fold and half cut off.
- The blue line down the edge of the sidebar after opening a page is gone. It was the focus ring of the main content area.
- “Today” and “Yesterday” headings use the local date. Before 07:00 in UTC+7 they were a day behind.

## 2026-11-16

### Changed
- Mindoist moved to https://mindoist.workspacesbeat.io.vn, and the status page to https://status.mindoist.workspacesbeat.io.vn, because the `workspacesbeat.site` domain expired. Sign in again at the new address; if you had installed the app or turned on notifications, do that again there too. https://mindoist.pages.dev keeps working.
- Signing in with Google and connecting Google Calendar return you to the new address. Production deploys now set that address and attach the new domain, so a deploy can no longer point them back at the expired one.

## 2026-10-18

### Fixed
- The estimate field in the task panel shows its full value. It was 24 px wide and the browser's number spinner took most of it, so a value like “45” was cut off. It now fits three digits and drops the spinner; arrow keys still change the value.

### Docs
- README: new screenshots of the HeroUI look (My Day, task details, the week calendar in dark mode, Quick Capture), and a feature list, tech stack, API table and environment variables checked against the current code. It no longer mentions FullCalendar, which the app stopped using.

## 2026-10-17 (later)

### Changed
- Staging and production now open in the HeroUI look by default. Anyone who picked a kit in Settings keeps it, and Classic stays one tap away in Settings › Appearance › UI kit (or `?ui-kit=legacy`). If the HeroUI files fail to load, the app still falls back to Classic.

### Fixed
- Quick Capture has rounded corners in Classic too. Its inner surface took its radius from a wrapper instead of the dialog and painted square corners over it.
- Quick Capture no longer closes under you when you reopen it right after adding a task. If the previous task was still saving, the dialog came back showing that task's text and then shut itself when the save finished. Reopening now starts an empty capture, you can add the next task straight away, and a failed save comes back for retry as before. If you had already started the next task, it is kept, and the error names the task that wasn't saved.
- With "reduce motion" on in the operating system, HeroUI popovers (for example Quick Capture's date picker) sometimes stayed open after Escape. Reduced motion forced a 0.01 ms transition onto every style change of every element, and React Aria waits for an exiting popover's transitions; an interrupted one left it mounted. Reduced motion now turns transitions off, which looks the same.
- When a request fails on the server, the API now always answers JSON with the usual CORS headers instead of a plain-text `500 Internal Server Error` that the app couldn't read. A temporary database problem (dropped or refused connection, too many connections, deadlock, serialization failure) answers `503` with `retryable: true` and `Retry-After: 1`, and a read that hits one is tried once more on the server first. Writes are never retried there, because the first attempt may already have saved.

### Validation
- 5 new Quick Capture unit tests fail on the previous code and pass now, including the exact race CI caught (the save finishing before you type).
- The date-picker Escape check with reduced motion went from stuck in about 1 of 10 runs to 70 of 70 closed. Summary calendar e2e passed 20 of 20 on the HeroUI build.
- New Edge checks in the `edge-db` lane use a real refused database connection: a bug answers JSON 500 with CORS, a database outage answers 503, a read is retried exactly once, and a write is not. Without the new error handling the check fails on the old plain-text 500.
- Each failure logs one `api_unhandled_error` JSON line (method, path, attempt, error code and message; no headers, bodies or tokens) in the Supabase function logs.

## 2026-10-17

### Changed
- The HeroUI (beta) kit now restyles the whole app, not only its own controls. Corners are rounder (10, 14 and 20 px instead of 6, 8 and 12). Cards, the countdown widget, the inbox banner and the calendar lose their 1px frame and sit on a soft shadow instead. Task rows become rounded cards with a little space between them. The current view in the sidebar is tinted with the accent color, and buttons, the sidebar "Add task" button, calendar navigation and segmented controls (density, UI kit, Plan/Focus/Shutdown, project view) are pills. Fields are white and borderless with a soft shadow, and show an accent ring on focus. In dark mode a faint light outline takes the place of the shadows.
- Before this, turning HeroUI on changed almost nothing you could see: the sidebar, task list, cards and calendar are Mindoist's own components, and the kit's buttons and fields had been matched to Classic on purpose.
- Classic is unchanged, pixel for pixel.

### Fixed
- With HeroUI, Quick Capture has rounded corners again. Its inner surface painted square corners over the rounded dialog. (Classic got the same fix later the same day.)

### Validation
- KIT-09 browser check: on the same account, Classic keeps its radii, framed cards and grey current view, while HeroUI shows the new radii, frameless lifted cards, the accent-tinted current view, pill buttons and segmented controls, and Quick Capture's rounded corners and fields. It fails if the new styles are removed.
- The contrast audit now evaluates `color-mix()` and translucent fills painted over their surface. It checks the new pairs (accent text on the tinted sidebar and Quick Capture chips, text on the pill tracks) in both themes for every accent preset: all pass AA, the lowest at 4.58:1.
- Classic screenshots of My Day, task details, the calendar, Settings and a 390px phone, in light and dark, match the previous release exactly.

## 2026-10-16

### Changed
- The HeroUI (beta) kit now moves. Its priority, color, tags and recurrence popovers, date pickers, "More actions" and "Move to" menus, and selects fade and scale in from their trigger (160 ms) and fade out (90 ms). Before, they appeared and disappeared instantly, so the kit looked identical to Classic. Dialogs keep HeroUI's own backdrop fade and zoom, retimed to Mindoist's motion tokens. Option and menu rows give a small press response. Colors, shapes, sizes and density are unchanged, and the Classic kit is untouched.
- With reduced motion turned on in the operating system, all of this motion is off.

### Validation
- KIT-08 browser checks (both CI lanes) record every animation. HeroUI panels must open and close with motion and be gone quickly. Dialogs must run exactly HeroUI's two animations at token timings. Reduced motion leaves nothing longer than 1 ms. Classic panels gain no new motion. The HeroUI check fails without the new styles.

## 2026-10-14

### Added
- A second UI kit built on HeroUI v3 (React Aria). Settings › Appearance › UI kit switches between Default, Classic and HeroUI (beta) on that device; `?ui-kit=heroui|legacy|default` in any URL does the same. The page reloads to switch, and only the chosen kit is downloaded — Classic users get no extra code.
- Each web environment picks its own default with the `VITE_UI_KIT` GitHub environment variable (`legacy` when unset), and can hide the Settings switch with `VITE_UI_KIT_SWITCHER=off`. Changing either needs a redeploy of the same commit, not a code change.
- The HeroUI kit covers buttons, inputs, checkboxes, switches, selects, loading skeletons, the date and date-range pickers, the TaskDetail priority/color/tags/recurrence popovers, the keyboard-shortcut dialog, the delete/discard/complete confirmations, and the TaskDetail "More actions" and project-board "Move to" menus (arrow keys, Home/End and typeahead). It keeps Mindoist's colors, accent presets, dark mode, density and radius scale. The time picker, accent picker, new-project dialog, review tabs and undo toast stay on the classic components.
- With HeroUI, date pickers start the week on Monday, show the neighbouring months' days and support arrow-key/PageUp/PageDown navigation; popovers are no longer clipped by the detail panel and flip above their trigger near the bottom of the screen.

### Fixed
- Enter now activates the focused button, link or menu item. The global shortcut handler used to swallow Enter everywhere outside text fields, so keyboard users could not press most buttons with it.
- On phones, Delete in the task panel's "More actions" menu now shows its confirmation. The dialog rendered underneath the task panel.
- In dark mode, delete buttons use dark text on the red, readable at AA. White on it was 2.77:1.
- If the HeroUI kit's script or stylesheet fails to load (for example, the CDN answers a just-deployed file with the app page), the app reloads once to retry and only then falls back to the Classic kit. Before, a failed stylesheet left HeroUI unstyled, and a failed script briefly showed the Classic kit before the stale-chunk reload.
- Deleting a task right after editing it in the task panel no longer sends saves for the deleted task. The pending autosave used to send PATCH requests that the server answered with 404. Undo already restored the task correctly.
- Quick Capture shows the full priority label ("Không ưu tiên" / "No priority"). The priority field was about 40px wide on desktop and cut the label off in both languages. The dialog is now up to 50rem wide and the fields are re-proportioned; phones are unchanged.

### Changed
- The column color picker in a project's "Add column" form has an accessible name.
- `<html>` carries `data-theme="light|dark"` next to the `light`/`dark` class.
- The unused `Badge` and `Progress` components are removed.
- The shadcn-style `--accent` color token is now `--hover-surface` (`bg-hover-surface`), freeing `--accent` for HeroUI. No visual change.

### Validation
- Unit tests run the same scenarios against both kits. CI gains an `e2e-heroui` lane that runs the full Playwright suite with HeroUI as the default, and `build-bundle` fails if HeroUI code reaches the eagerly loaded bundle.
- The contrast audit also checks the HeroUI kit: 11 text/fill pairs in both themes and every accent preset. It caught two failing pairs (success text on green, dark-theme danger text), both fixed. Design enforcement now also fails if HeroUI's default theme is imported, if HeroUI is imported outside the lazy kit, if the adapter is missing a variable the kit reads, or if a kit wrapper hardcodes a color.
- New browser checks (`ui-kit-acceptance.spec.ts`) run in both CI lanes. They cover the accent preset, keyboard-only use of the task panel (checkbox, priority, actions menu, confirmation, date picker, calendar view, shortcuts), and phone-width fit of every popover, menu and confirmation.
- Browser checks also pick dates with the browser set to UTC−7 and UTC+14 (Today and a picked day keep their date across a reload), and switch kits from Settings and from `?ui-kit=`.
- The contrast audit now covers delete buttons in both themes.
- A `bundle-diff` CI job builds the PR base and head and reports how much the eagerly loaded bundle changed, with a warning above 2 KiB gzip. This change adds 1.74 KiB to the Classic kit (346.46 → 348.21 KiB).
- Browser tests that selected elements by Classic-only markup (`button[...]` tags, day buttons named only by their number, an unnamed combobox) now use kit-neutral test ids, `data-state` and `data-calendar-day`.
- Browser checks serve the HeroUI script or stylesheet as an HTML page once (it must recover with one reload) and on every request (it must fall back to Classic). Another check edits a task, deletes it, undoes, and asserts that no save was sent after the delete. Each check fails without its fix.
- A browser check measures the Quick Capture project and priority labels in Vietnamese at 1440px and 390px. It fails on the previous layout.

## 2026-10-11

### Added
- Quick Capture has a task color row (no color plus the eight task colors). A color picked there wins over the calendar slot's color.
- The Completed view has a search box and filters by project and by completion date (any time, this week, this month).
- Search ignores Vietnamese diacritics, in the Completed view and in the `?` command-bar search. Completed tasks in `?` results show a check mark and their completion date.
- Obsidian review notes include each task's description, estimate, pomodoro count and tags, and can be limited to completed tasks.

### Fixed
- A tab left open across a deploy no longer dies on a bare "Something went wrong!" screen when it asks for a screen chunk that the new build replaced. It reloads once into the new version; other route errors show a translated message with a Reload button.
- The Summary calendar shows a completed task that has no deadline on the day it was completed.
- The inbox banner and the search result count are translated instead of hardcoded English.

## 2026-09-25

### Fixed
- Clicking a task in Calendar opens its details next to the calendar instead of switching to the All tasks view. This applies to time blocks, month cells, deadline markers, the planning panel, subtask links in the inspector, the keyboard open shortcut, and the narrow-screen inspector.

### Validation
- The Calendar browser check now asserts the page stays on `/calendar` after opening and completing a task from the grid. It fails on the previous code.

## 2026-09-06

### Fixed
- Calendar time-grid events are now easier to read with taller short-duration blocks and larger title/time text.
- Task Inspector now supports editing tag names and colors, preserves failed edit drafts, and removes deleted tags from task drafts. Tag deletion unlinks tasks; recreating the name restores the tag without restoring old assignments. Node and Edge APIs report duplicate names as conflicts.
- Recurring completion now runs in a transaction with a locked task and unique series occurrence. Concurrent completion, reopen/retry, and a deleted next occurrence no longer create duplicates; rescheduling preserves the series count. Next occurrences use the public task response contract.
- Recurrence lookup uses the next occurrence directly instead of materializing ten years of dates. Date-only English Quick Add input no longer invents a noon deadline.
- Session restore and token refresh cannot overwrite a later login/logout. Each signed-in workspace owns its query cache, so pending responses from a previous session cannot populate a new account's lists. Clearing a task description now persists an empty value.
- Pending task mutations reconcile with their original view after navigation. Tag editing uses the shared default color token.

### Validation
- Added PostgreSQL regressions for recurring completion and tag recreation, component tests for editing/deleted tags and session races, a browser tag lifecycle case, and equivalent Edge smoke assertions used by CI and both deployment environments.
- Calendar browser checks open the task's target week so future deadlines and Friday ranges remain valid across week boundaries.
- This release adapts the local stabilization fixes onto current `main` and its date-only deadline contract; it does not deploy the older July application or replace the user's timezone settings with fixed UTC+7.

## 2026-09-03

### Added
- JSON export/import now carries account settings and safe browser preferences, including Obsidian configuration, without exporting authentication or integration secrets.
- The public landing page can expose a Better Stack live service-status link through the optional `VITE_STATUS_PAGE_URL` setting.

## 2026-09-01

### Added
- Summary now has project-aware weekly (Monday–Sunday) and monthly task ledgers with daily groups, period totals, and one-click Markdown handoff to Obsidian through the official Obsidian URI flow (no plugin required).
- Weekly and monthly Obsidian notes can be previewed and copied before sending, including frontmatter and task checkboxes.
- Settings → Integrations now includes per-account, per-device Obsidian vault, vault-relative folder, and separate weekly/monthly filename templates with validation and destination previews.

### Fixed
- Opening a task from Summary now keeps the `/review` workspace and selected month/list in place while showing Task Inspector, instead of navigating away to the standalone task route.
- Completed tasks now keep a visible strike-through across Calendar time blocks, all-day chips, deadlines, and month cells; the time grid also uses slightly taller slots, wider day columns, and more readable time labels.
- Global Quick Capture now uses Mindoist-styled, localized date and time pickers instead of the browser's native calendar, with a clearer responsive planning row and safer keyboard/touch targets.

## 2026-08-13

### Added
- Web planning now includes the command center, quick task capture, project-aware task creation, Today rituals, countdown visibility, keyboard selection, and a denser task inspector with scheduling, tags, reminders, subtasks, and checklists.
- Calendar planning now supports inline task creation, linked working-time blocks, project/task colors, and a Monday-to-Friday five-day view.
- Android v0.1.12 brings the new Today, Calendar, Projects, and Review workflow to the native app, including project/tag management, countdowns, quick add, task detail, offline recovery, and direct calendar scheduling.
- The API now includes scoped API keys, agent drafts, per-field sync metadata, task estimates, snoozing, and time-block actuals needed by the new planning flows.

### Fixed
- API-key scopes no longer grant access to unrelated account, settings, export, backup, or restore operations.
- Web and mobile sync now clear accepted queue entries correctly and send actual per-field patches, preventing stale full-row snapshots from overwriting newer edits.
- Concurrent optimistic task creation now reconciles only its own placeholder, and keyboard range selection uses the same state as the visible bulk-action bar.
- Android Today no longer places a floating Add button over countdowns, the empty state, or the first task; Add is now an inline empty-state action or a header action when tasks exist.

## 2026-08-11

### Added
- Web Task Detail now has a compact planned-time editor with explicit date, start, and end controls. Selecting a timed range directly on Calendar creates the task and its linked time block, shows the full range in the create dialog, and keeps it visible after refresh.

### Fixed
- Completed tasks with planned-time blocks now keep their calendar history while showing the task title struck through, matching Task Detail and other completed calendar events.

## 2026-08-10

### Added
- Android now includes a resizable home-screen widget with the top three open tasks, project colors, deadline metadata, and one-tap app launch.
- When notifications are enabled, Android keeps a quiet current-task overview in the status bar; actual deadline reminders remain the only alerts that ring or appear as heads-up banners.

## 2026-08-09

### Added
- Mobile Task Detail now supports subtasks, recurrence presets, tags, and reminders; unsaved edits in Task Detail and Quick Add are protected by a discard confirmation.
- Mobile notifications now open the exact task and expose Complete and Snooze actions. Offline edits also have an explicit Sync now action.
- Mobile onboarding, a Today planning summary, an actionable weekly review, a phone-friendly 3-day calendar view, Google Calendar connection management, and global task search are now available in the native app.

### Changed
- Mobile Task Detail now uses one completion-time model: Due day is a single Deadline, while Timeline adds a start date and keeps its final date/time as the same Deadline. The raw time-block editor and scheduled-session summary are both removed from Task Detail.
- Long mobile task lists now use virtualized rendering without collapsing Android rows, duplicate page titles and duplicate quick-add controls were removed, and key web Task Detail controls now keep touch-friendly targets on smaller screens.
- Calendar accessibility labels and save errors on the web are now localized in English and Vietnamese.

## 2026-08-05

### Added
- Telegram task previews now show inline Confirm/Cancel buttons alongside the existing text reply, so a tap applies the draft directly instead of relying on the model to interpret a free-text confirmation.
- Telegram task creation (single and batch) accepts a `startDate` for date-range tasks, validated against the due date.
- Telegram task creation accepts an end time alongside the due time to create a linked planned-time block (e.g. "15:00 to 16:00"), for single tasks.
- Telegram can now find an existing task by title and preview a field edit (title, project, color, priority, dates, or time) before applying it; an ambiguous search returns a numbered list instead of guessing which task was meant.

## 2026-08-04

### Added
- Telegram can now preview and atomically create 2–20 tasks in one confirmed batch, applying shared project, tags, color, priority, and due fields. A requested missing tag is staged explicitly and created only with the confirmed batch; retries cannot duplicate the tasks.

### Fixed
- Mobile signed users out on every cold start with no network. `auth-context.tsx` cleared the stored session on *any* failure to re-verify it against the server, without distinguishing "the device is offline" from "the server rejected the token" — the same distinction `use-resource.ts` already made correctly for data fetching. The underlying cause: `auth/api.ts` threw a plain `Error` for network failures instead of the `ApiError(status: 0)` the rest of the app uses to mark "never reached the server", so the check had nothing to key off. Both now follow that convention; a real 401/expired-token rejection still signs the user out, but a network hiccup now keeps the cached session and lets the offline cache (SQLite/IndexedDB) carry the rest of the app.

## 2026-08-03

### Added
- Telegram integration settings now include an expandable, bilingual usage guide with the connection flow, confirmation rule, and practical examples for creating, reviewing, querying, summarizing, editing, or cancelling task requests.

### Fixed
- Telegram now rejects delayed backlog before invoking the LLM, deduplicates retried message updates, hides provider internals from chat errors, and treats a missing shared Telegram channel as an unhealthy PicoClaw runtime.
- Mobile reminders are now scheduled on the device rather than pushed from the server, so a task's due time, a countdown's target and its early warning, and a manual reminder all fire with no network at all. The v0.1.0 Android build shipped without its Firebase configuration and could never obtain a push token, which left it unable to show any notification whatsoever; reminders no longer depend on that path. The server continues to deliver the same reminders to browsers over web push, and now excludes the native transport so a phone never shows the same reminder twice.
- Android builds now use the official Mindoist diamond logo for the legacy launcher icon, adaptive icon, themed monochrome icon, and splash screen instead of Expo's starter artwork.

## 2026-08-01

### Fixed
- The public homepage now exposes the exact `Mindoist` product name as its document title, application metadata, and visible primary heading, plus its purpose, Google Calendar behavior, and policy links in server-delivered HTML for OAuth branding verification.

### Added
- Google Calendar sync can now be enabled per project. Only tasks and planned time from selected projects are exported; Mindoist-owned events are removed from Google when their task/project is explicitly deleted, while Google-origin events remain a read-only overlay in Mindoist and cannot be edited or deleted there.
- Mobile Countdown now matches the web presentation with a responsive two-column card grid, cached cover images with a readable scrim and graceful image fallback, and an image URL field in the create/edit form.
- Mobile Calendar now includes a Week view with a Monday-first seven-day strip, event density dots, weekly agenda groups, and week-by-week navigation across month and year boundaries.

## 2026-07-31

### Added
- The mobile app now reads the signed-in account's real data instead of hard-coded previews. Today, Inbox and Projects come from `GET /tasks` / `GET /projects`, tasks can be completed and reopened from the phone, and Quick Add creates real tasks using the shared `@mindoist/shared/nlparse` parser ("mua sữa ngày mai 9h p1"). Every screen now has explicit loading / error+retry / empty states and pull-to-refresh, and an expired token signs the session out instead of leaving every screen stuck.
- Mobile Calendar is a real calendar: a Monday-first month grid with per-day density dots, an Agenda view grouped by day, and a Day timeline placing time blocks and deadlines on an hour track. Data comes from `GET /calendar/projection` plus read-only Google events from `GET /calendar/providers/google/events`; not connecting Google shows a hint rather than an error.
- Android push notifications. New `DeviceToken` model and `POST`/`DELETE /push/devices` endpoints, plus an Expo Push transport (`apps/api/src/push/expo.ts`) that `sendPushToUser` fans out to alongside web push — so the existing reminder worker delivers to phones with no changes of its own. On the phone, More → Thông báo requests permission explicitly (never on cold start), registers the Expo push token, and drops it again on sign-out; tapping a notification opens the matching tab.
- Mobile test harness: `jest-expo` with 44 unit tests covering the API client, Today/Inbox selection and due labels, month-grid construction, and the push registration flow.
- `DELETE /auth/account` — in-app account deletion, which Google Play requires of any app that lets users create an account and which the API had no endpoint for at all. Confirmation is the account's own email typed back, not a password: accounts created through Google get a random password they have never seen. Every `User` relation cascades, so one delete takes tasks, projects, notes, device tokens and the rest with it.
- Mobile Task Detail: edit title, description, due date and time (native picker), priority, and project; complete/reopen; delete to Trash; view subtasks; add, tick and remove checklist items. Tapping a task in any list opens it.
- Mobile project management: create, rename, recolor and delete projects from the Projects tab, using the app-wide borderless-swatch color picker.
- Mobile Upcoming / Overdue / Completed / Trash views and task search, reachable from More; trashed tasks can be restored.
- Mobile Settings: Pomodoro durations, work hours per day, and a one-tap "use this device's time zone" — plus the account-deletion flow, gated behind typing the account email.
- Mobile Countdown, reachable from More: list, create, edit and delete, with target date and optional time (native picker), colour, a reminder offset matching what the worker already sends (none / same day / 1 / 3 / 7 days before), and the "show on Calendar" flag. Day counts and ordering are ported from the web list, so an already-passed countdown sorts after every upcoming one rather than ahead of them. Countdown notifications now open More instead of Calendar, which only shows the ones flagged `showInCalendar`.

### Fixed
- Push notifications were unreachable on an Android emulator — the main development target — because `isPushSupported()` refused whenever `Device.isDevice` was false. That flag is false on every emulator, but only an *iOS simulator* genuinely cannot receive remote notifications; an Android emulator with Google Play services registers with FCM like a handset. The check is now iOS-only.
- The "Bật thông báo" button never appeared on Android 13+: a `POST_NOTIFICATIONS` permission that has never been requested reports as `denied`, and the status mapping treated that as a permanent refusal, offering only "open system settings". It now distinguishes a real refusal (`denied` with `canAskAgain: false`) from one that has simply not been asked yet.
- Every mobile screen crashed with "Maximum update depth exceeded" as soon as it mounted: `useRefreshOnFocus` passed the refresh callback straight into `useFocusEffect`'s dependency array, so each refresh set state, which re-rendered, which produced a new callback identity, which re-ran the focus effect. The callback is now read through a ref with an empty dependency array. Related hardening in the same pass: the disabled branch of `useResource` returns the existing state object instead of allocating a fresh one, and the two render-phase ref assignments moved into effects (the React Compiler is enabled for this app).
- The mobile app failed to start at all in Expo Go on Android: `expo-notifications` throws the moment it is imported there (remote notifications were removed from Expo Go in SDK 53), which took down the root layout's module and left every screen with "Route ./_layout.tsx is missing the required default export". The module is now loaded lazily behind a guard (`src/notifications/expo-notifications.ts`), so Expo Go keeps working for everything except push — which needs a development build regardless.
- `android.googleServicesFile` pointed at a git-ignored file, so Expo logged "Could not parse Expo config" on every reload for anyone without a Firebase project. It is now added conditionally from `app.config.js` only when the file is actually present.

## 2026-07-30

### Fixed
- Editing a task (PATCH) failed with a CORS preflight error on the split-domain deploy (web and API on separate subdomains): `@fastify/cors` v11's default `methods` list is `GET,HEAD,POST` only (older versions defaulted to include PUT/PATCH/DELETE too), and the API's `cors` registration never overrode it. Same-origin deploys never hit this because same-origin requests skip CORS preflight entirely. Now explicitly allows `GET,HEAD,POST,PUT,PATCH,DELETE`.

## 2026-07-29

### Fixed
- `apps/web/Dockerfile` never learned about the new `@mindoist/design-tokens` workspace package that `apps/web` now depends on - it only `COPY`s `packages/shared`, so the isolated Docker build had no source for it at all (`pnpm --filter @mindoist/web build` failed) even though it built fine locally, where pnpm's existing workspace symlinks already had it. Added the missing `COPY`/build step for both the `deps` and `build` stages; verified with a real `docker build`, not just local `pnpm build`.

### Added
- EPIC R task/calendar architecture: explicit Deadline values, multiple planned `TimeBlock` entities, external calendar links, provider abstraction, idempotent sync v2, and additive Prisma migrations that preserve the legacy rollback path.
- A shared three-layer `@mindoist/design-tokens` package for web and mobile, with independent brand, status, priority, project, and provider color ownership.
- Task Detail v2 property registry and independent Deadline/Planned time editing, plus mobile Agenda/Day/3-day calendar surfaces.
- Tags are now actually usable: a "+" next to Tags in the sidebar creates one, and Task Detail has a tag picker (multi-select dropdown) to assign/remove tags on a task. The `/tags` API and sidebar tag list existed before this, but nothing in the UI could create a tag or attach one to a task.

### Fixed
- Expo Metro now watches the monorepo root and resolves pnpm workspace packages, so mobile Android/iOS bundles can import `@mindoist/design-tokens` at runtime instead of failing after a successful TypeScript check.
- Task autosave now updates without closing the inspector; stale initial fetches can no longer overwrite newer mutations, and partial mutation responses are normalized so missing `tagIds` cannot crash task rows after complete/reopen/Pomodoro actions.
- Reloading during an in-flight `/auth/me` request no longer signs the user out: persisted tokens are removed only after an explicit authentication rejection, not after an abort or transient network failure.
- Playwright runs block service workers for deterministic navigation/reload behavior, and calendar assertions target visible event content rather than hidden accessibility tooltips.
- `useTags` fetched on every mount with no auth gate at all (unlike every sibling data hook), including on the login screen with no token yet — the source of the "Missing token" 401 on `/tags` seen while debugging the split-domain deploy. Now gated behind `Boolean(user)` like `useNotes`/`useCountdowns`.
- Task responses (list, single, create, update) never included which tags a task had — the `taskTags` join table was written to (for recurring-task copies) but never read back into any response.

### Changed
- Task Detail now progressively discloses properties and autosaves through a dedicated callback; Deadline and Planned time remain separate concepts throughout DTO, API, local sync, and UI.
- Calendar now consumes a headless projection of TimeBlock, Deadline, and external-event kinds. Dropping backlog work creates a time block; dragging/resizing planned work no longer mutates its deadline.
- Calendar redesigned for a cleaner, Akiflow-inspired look, focused especially on Week view:
  - New custom toolbar (previous/next, Today, centered date range, Month/Week/Day segmented control) replacing FullCalendar's default one, for full control over spacing and the "selected view" treatment.
  - Week/Day timed events now render as their own card: time + title, an icon when the task has a note, adaptive 1-2 line title depending on how tall the slot is, and a bold left border in the task's priority/custom color.
  - Overlapping timed events now split into side-by-side columns automatically instead of visually stacking with an offset.
  - Week/Day auto-scrolls to roughly the current time (an hour of context above "now") when opened, instead of a fixed 8am.
  - The current-time line is now a thin red line with a round dot at its start (was primary-colored with the dot hidden).
  - Today's column header in Week/Day view now gets a filled pill badge, matching the existing month-view "today" treatment.
  - Extracted `CalendarHeader`, `CalendarToolbar`, and `CalendarEventCard` out of the monolithic `CalendarView` component.

### Fixed
- Timegrid hour/day-divider grid lines never actually rendered at any opacity - a pre-existing `border: none !important` reset on every table cell forced `border-style: none`, and every tuning pass only ever changed the border *color*, which has no visual effect without a style. Now sets the full border shorthand, and lands at a level that's genuinely visible as a line without reading as a heavy table border.
- A multi-day task (start date ≠ due date) rendered as multiple disconnected single-day pills instead of one continuous range bar, both on the Month view and the Week/Day "All day" row - every day-segment of the span was getting full corner rounding and its own colored left border. Now only the true start/end segments round their outer corners, so the bar reads as one continuous strip (matching TickTick's rendering, which prompted the comparison).
- Found investigating the above: month-view and all-day-row events had *no visible title text at all* - a custom `eventContent` callback (added for the Week/Day event-card redesign) returning `undefined` for those events doesn't fall back to FullCalendar's default rendering as assumed; it renders empty content. Now reproduces the default markup explicitly.

## 2026-07-28

### Added
- Rate limiting on registration and login (per-IP and per-email) to curb spam signups and credential-stuffing attempts.
- Accounts created via Google sign-in can now set a password from Settings > Account, so email/password login works afterward too.
- Summary now has a Week/Month view switch, backed by a full monthly calendar overview (previously week-only; renamed from "Weekly Review" to "Summary" to match).
- Delete a project from its workspace header (with an in-app confirm dialog) — the API supported it, but nothing in the UI ever called it before.
- Quick-complete checkbox next to the task title in Task Detail, instead of only the "Complete" button in the footer.
- Completed tasks now show dimmed (not hidden) on both Calendar and the Summary calendar overview, so a day's finished work stays visible.

### Fixed
- Calendar Week/Day view no longer overflows its card — the time grid stayed at natural height instead of scrolling inside its container.
- Minor accessibility polish: proper labels on the Notes list/editor and Countdown form.
- Google sign-in could get stuck on the login screen until a hard refresh — the PWA service worker was serving the cached app shell for the OAuth callback instead of letting it reach the API.
- Login/register email is now case-normalized, so "Foo@x.com" and "foo@x.com" can't create two separate accounts.
- Editing or completing a task from the Summary view didn't refresh Summary's own data, so the change wasn't visible there until a full page reload.
- The completed-task dimming above didn't actually show anything at first: Calendar was fetching tasks with a filter that excluded completed ones entirely, so there was nothing to dim.
- Project Kanban board: each column now scrolls independently instead of growing the whole page, and open tasks always sort above completed ones within a column.
- Calendar's "+more" popover (Month view) was transparent, so the day cell behind it bled through and text overlapped unreadably — it now has a proper opaque background.
- Calendar page's "Today" panel only matched a task's exact due date, so a multi-day task spanning today (start date before, due date after) never showed up there even though it's plotted as an in-progress bar on the calendar right next to it.
- A task with both a date range and a specific due time silently lost the time entirely - it always rendered as an all-day spanning bar. Now a due time always wins: the task shows as a timed event on its due date instead.

### Changed
- Calendar Week/Day time-grid rows are ~23% shorter (2.2rem → 1.7rem per 30 min), so more of the day is visible without scrolling.
- Calendar Week/Day event cards read more like solid Akiflow-style blocks: overlapping events no longer touch edges or wrap their time label into broken text, priority-colored events use a bolder tint than the month view's chips, and cards have noticeably more internal padding.
- A task's custom color now also shows as a bold left border in the task list (previously only a soft background tint), so the color reads more clearly at a glance.
- Fixed a root-cause bug behind the border-color issues above: `index.css`'s global `*, *::before, *::after { border-color: var(--border) }` reset lived outside any `@layer` block, so — per the CSS cascade layers spec — it always beat Tailwind's own utility classes (which live inside Tailwind's `utilities` layer) regardless of specificity. Every `border-l-[...]` color anywhere in the app was silently overridden by the flat default gray until this reset moved into `@layer base`.
- Fixed: the Calendar page's Today/Backlog panel's priority-colored border used a class built via string interpolation (`` border-l-[var(--color-p${priority})] ``); Tailwind's build-time scanner can't see dynamically-constructed class names, so it never generated CSS for any of the 4 variants. Replaced with 4 statically-spelled-out classes so Tailwind can find them.
- Fixed: a task's custom color never actually showed in the Calendar page's Today/Backlog side panel — the row's left-border class only defined a CSS variable without ever using it as the actual border color, so every custom-colored task silently fell back to the same default gray border.
- Fixed: reloading (or opening a bookmarked/typed URL for) a client-side route that shares a path prefix with an API route (e.g. `/tasks/:id`) in the dev server showed the API's raw JSON error instead of the app — the dev proxy forwarded any matching path straight to the API with no way to tell a real browser navigation from the app's own fetch calls. It now falls through to `index.html` for navigation requests (`Accept: text/html`), matching the same distinction already made in the production nginx config.

## 2026-07-27 — 2026-07-28

### Changed
- Production deploy simplified: the web container now serves the built SPA with `vite preview` instead of bundling nginx; the API's Docker build no longer needs manual memory tuning.
- Fixed a migration ordering bug (`add_work_hours_per_day` depended on a column only created by a later migration) that only surfaced on a true from-empty `prisma migrate deploy`.

## 2026-07-26

### Added
- Direction B workspace redesign, following a full UI/UX audit.
- EPIC D: surface layering, metadata chips, and accessibility (AA contrast) fixes across the app.

### Fixed
- Task color tint now persists correctly on a selected row.
- Themed date picker for countdowns; removed a duplicate Import/Export nav entry.

## 2026-07-23

### Changed
- Consolidated the Settings page (Google Drive backup, countdowns, task color now live together).

## 2026-07-21

### Added
- Google Drive backup — export and restore all user data.
- Calendar UI redesign (softened styling, dark-mode fixes).
- TaskDetail visual polish; priority is now optional (nullable).

## 2026-07-20

### Added
- Offline-first sync engine (IndexedDB cache via Dexie + mutation queue).
- Quick Notes with Markdown support.
- PWA support — installable app, Web Push notifications.
- Calendar view (FullCalendar month/week/day) with drag-to-reschedule.
- Google Calendar integration — OAuth connect, two-way sync (push tasks as events, pull existing events), last-write-wins conflict handling.
- Keyboard shortcuts and dark mode.
- TickTick CSV import with a dry-run preview.
- Pomodoro timer, due countdowns, Kanban project workspace, and the Summary Dashboard.

## 2026-07-18

### Added
- Initial data model (Prisma schema, 9 models) and API foundation (Fastify).
- Authentication (JWT-based login/register) and bilingual support (English/Vietnamese).
- Test harness — Vitest for unit tests, Playwright for end-to-end.
- Web UI foundation — sidebar, task list, task detail panel.
- Quick Add — natural language date/time parsing for both English and Vietnamese input.
- Design system — Tailwind CSS v4 + shadcn/ui with semantic tokens.
