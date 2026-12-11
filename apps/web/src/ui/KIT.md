# Kit files in this project

Copied from the Observability UI Kit (github.com/Phieu-Tran/observability-ui-kit), commit `f007be2`, on 2026-12-11.
These are your files now: change them freely. To take kit fixes later, diff the kit folders between `f007be2` and a newer commit
(`git diff f007be2..HEAD -- src/<folder>` in the kit) and apply what you want. Its CHANGELOG.md says what changed.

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
- `blocks/settings-section`
- `blocks/sidebar-layout`
- `blocks/stats-row`
- `composites/_chart`
- `composites/_dom`
- `composites/_i18n`
- `composites/app-shell`
- `composites/bar-chart`
- `composites/carousel`
- `composites/chart-legend`
- `composites/scroll-spy`
- `composites/shape`
- `composites/side-nav`
- `composites/sparkline`
- `composites/trending`

## Local changes (re-apply when taking kit updates)

Mindoist changed these kit files; everything else is byte-for-byte the kit's (apart from LF line endings).

- `composites/app-shell`: `scroll="main"` (the frame fills the viewport and only `<main>` scrolls, for the calendar's
  full-height grid), `mainId` (skip-link target), `menuButtonAttributes` (test id on the phone menu button).
- `blocks/sidebar-layout`: passes `onNavigate`, `scroll`, `mainId`, `navAttributes`, `menuButtonAttributes` and an
  optional `sidebarFooter` through to AppShell / SideNav; content column is `h-full` in `scroll="main"`.
- `composites/side-nav`: per-item `attributes` (test ids), a section `action` (e.g. "Add project") and `emptyText`, and
  a parent item with an `href` stays a link with a separate fold button (projects with sub-projects).
- `composites/_i18n`: explicit return type for `useKitI18n` (TS2742 under this repo's `tsc -b`); two SideNav messages
  (`sidenav.expandItem`, `sidenav.collapseItem`) in English and Vietnamese.
- `blocks/stats-row`: per-item `attributes` (test ids).
- `blocks/auth-layout`: `SocialProvider.attributes` / `isPending`; the footer wrapper is a `<div>` (it holds a `<nav>`).
