/**
 * Design enforcement. The app is built from the Observability UI Kit on the
 * HeroUI v3 default theme (see src/ui/KIT.md), so these checks guard:
 *  - colours come from HeroUI semantic tokens, the kit chart palette
 *    (src/ui/kit.css) or @mindoist/design-tokens (priority, project and
 *    provider identity) — never literals, never the retired shadcn names;
 *  - the calendar/task identity colour rules from EPIC D;
 *  - motion tokens and reduced motion.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { hues, projectColors } from '@mindoist/design-tokens';

const SRC_DIR = join(__dirname);
const REPO_ROOT = join(__dirname, '..', '..', '..');
const DESIGN_TOKEN_CSS = join(REPO_ROOT, 'packages', 'design-tokens', 'web.css');
const PROJECTION_SOURCE = join(SRC_DIR, 'features', 'calendar', 'projection.ts');
const TASK_COLOR_SOURCE = join(SRC_DIR, 'lib', 'task-colors.ts');
const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      out.push(...walk(full, exts));
    } else if (exts.includes(extname(entry))) {
      out.push(full);
    }
  }
  return out;
}

const KIT_DIR = join(SRC_DIR, 'ui');
const cssFiles = walk(SRC_DIR, ['.css']).filter(f => !f.startsWith(KIT_DIR));
const tsxFiles = walk(SRC_DIR, ['.tsx']).filter(f => !f.endsWith('.test.tsx') && !f.startsWith(KIT_DIR));
const allSourceFiles = walk(SRC_DIR, ['.css', '.tsx']).filter(f => !f.endsWith('.test.tsx') && !f.startsWith(KIT_DIR));
const appCode = walk(SRC_DIR, ['.css', '.tsx', '.ts']).filter(f => !/\.test\.tsx?$/.test(f) && !f.startsWith(KIT_DIR));

describe('Design enforcement (Observability UI Kit on HeroUI)', () => {
  it('1. no color-mix(in srgb) anywhere (D6 migrated all of it to in oklch)', () => {
    const offenders: string[] = [];
    for (const file of allSourceFiles) {
      const text = readFileSync(file, 'utf8');
      if (text.includes('color-mix(in srgb')) offenders.push(file);
    }
    expect(offenders, `color-mix(in srgb ...) found in: ${offenders.join(', ')}`).toEqual([]);
  });

  it('2. every border-radius declaration uses the HeroUI radius scale or the pill/circle whitelist', () => {
    // Allowed: var(--radius-chip|control|panel), var(--radius), var(--field-radius),
    // calc(var(--radius) * n), any combination of those with "0", plus
    // 999px/9999px/50%/inherit (fully round: not a size choice).
    const tokenPattern = /^(var\(--(radius(-(chip|control|panel))?|field-radius)\)|calc\(var\(--radius\)\s*\*\s*[\d.]+\)|0)$/;
    const wholeValuePattern = /^(999px|9999px|50%|inherit)$/;
    const declRe = /border-radius:\s*([^;]+);/g;
    const offenders: { file: string; value: string }[] = [];

    for (const file of cssFiles) {
      const text = readFileSync(file, 'utf8');
      let m: RegExpExecArray | null;
      while ((m = declRe.exec(text))) {
        const raw = m[1].trim().replace(/\s*!important$/, '');
        if (wholeValuePattern.test(raw)) continue;
        const parts = raw.replace(/\s*\*\s*/g, '*').split(/\s+/).map(p => p.replace(/\*/g, ' * '));
        const allTokens = parts.every(p => tokenPattern.test(p));
        if (!allTokens) offenders.push({ file, value: raw });
      }
    }
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('3. only HeroUI semantic colour names: no retired shadcn tokens in app code', () => {
    // The kit's colour contract (DESIGN.md of the kit): bg-surface, bg-default,
    // text-muted, bg-accent, text-danger, border-separator… Mindoist's old
    // names meant something else (its "muted" was a surface, HeroUI's is text).
    const retired = /(?<![\w-])(?:[\w:[\]&-]+:)?(?:bg|text|border|ring|fill|stroke|from|via|to|outline)-(?:muted-foreground|primary(?:-foreground)?|card(?:-foreground)?|popover(?:-foreground)?|destructive(?:-foreground)?|secondary(?:-foreground)?|hover-surface(?:-foreground)?|sidebar(?:-[a-z]+)?|input|ring)(?![\w-])|var\(--(?:primary|muted-foreground|card|popover|destructive|secondary|hover-surface|sidebar|input|ring)\b/;
    const offenders = appCode.filter(file => retired.test(stripComments(readFileSync(file, 'utf8'))));
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('4. no color-mix() mixes a hue-bearing token into an opaque neutral (the D3/D6 hue-drag bug)', () => {
    // The bug (D-design-overhaul-2026-07-25 §2.6): color-mix(in oklch, X%,
    // <opaque near-zero-chroma neutral>) drags the result's hue toward the
    // neutral's own hue no matter how small its chroma is. Mixing into
    // `transparent` is fine (no competing opaque hue) — this only flags a
    // hue source mixed into a *named*, opaque neutral surface token.
    const hueSource = /var\(--(accent|danger|warning|success|color-p[1-4]|calendar-event-accent|task-color-accent)\b/;
    const opaqueNeutralTarget = /var\(--(background|border|foreground|muted|default|surface|overlay)\b(?!.*,\s*transparent)/;
    const colorMixRe = /color-mix\(in oklch,\s*([^,]+),\s*([^)]+)\)/g;
    const offenders: { file: string; match: string }[] = [];

    for (const file of cssFiles) {
      const text = readFileSync(file, 'utf8');
      let m: RegExpExecArray | null;
      while ((m = colorMixRe.exec(text))) {
        const [full, first, second] = m;
        if (hueSource.test(first) && opaqueNeutralTarget.test(second) && !/transparent/.test(second)) {
          offenders.push({ file, match: full });
        }
      }
    }
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('5. no raw hex/rgb() color literal inside a .tsx inline style prop (token-driven var() is fine)', () => {
    const styleBlockRe = /style=\{\{([^}]*)\}\}/g;
    const rawColorRe = /#[0-9a-fA-F]{3,8}\b|rgba?\([\d\s.,%]+\)/;
    const offenders: { file: string; snippet: string }[] = [];

    for (const file of tsxFiles) {
      const text = readFileSync(file, 'utf8');
      let m: RegExpExecArray | null;
      while ((m = styleBlockRe.exec(text))) {
        if (rawColorRe.test(m[1])) offenders.push({ file, snippet: m[0] });
      }
    }
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('6. no raw hex/rgb color literal outside the design-token package', () => {
    const rawColorRe = /#[0-9a-fA-F]{3,8}\b|rgba?\([\d\s.,%]+\)/;
    const offenders = allSourceFiles.filter(file => rawColorRe.test(stripComments(readFileSync(file, 'utf8'))));
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('7. every shared hue has project and task colour coverage in both themes', () => {
    const tokenCss = readFileSync(DESIGN_TOKEN_CSS, 'utf8');
    const appCss = readFileSync(join(SRC_DIR, 'index.css'), 'utf8');
    const missing: string[] = [];

    for (const hue of hues) {
      if ((tokenCss.match(new RegExp(`--color-project-${hue}:`, 'g')) ?? []).length !== 2) missing.push(`${hue}:project-light-dark`);
      if ((appCss.match(new RegExp(`\\.task-color-${hue}\\s*\\{`, 'g')) ?? []).length !== 2) missing.push(`${hue}:task-light-dark`);
    }
    for (const role of ['--task-color-bg:', '--task-color-border:', '--task-color-text:']) {
      if ((appCss.match(new RegExp(role, 'g')) ?? []).length < 2) missing.push(`${role}:light-dark`);
    }
    expect(missing, JSON.stringify(missing, null, 2)).toEqual([]);
  });

  it('8. calendar event classes cannot take over the identity background hue', () => {
    const eventBlockRe = /\.calendar-[^{]*-event[^,{]*\{([^}]+)\}/g;
    const backgroundRe = /(^|;)\s*background(?:-color)?\s*:\s*([^;]+)/m;
    const offenders: { file: string; value: string }[] = [];
    for (const file of cssFiles) {
      const text = stripComments(readFileSync(file, 'utf8'));
      let block: RegExpExecArray | null;
      while ((block = eventBlockRe.exec(text))) {
        const background = backgroundRe.exec(block[1]);
        if (background && !/--color-[\w-]+-fill/.test(background[2])) offenders.push({ file, value: background[2].trim() });
      }
    }
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('9. calendar projection derives its hue vocabulary from design tokens', () => {
    expect(Object.keys(projectColors.light)).toEqual([...hues]);
    const projection = stripComments(readFileSync(PROJECTION_SOURCE, 'utf8'));
    const taskColors = stripComments(readFileSync(TASK_COLOR_SOURCE, 'utf8'));
    expect(projection).toContain('effectiveTaskColor');
    expect(taskColors).toContain("hues, type Hue");
    expect(projection).not.toMatch(/new Set\(\s*\[['"]/);
    expect(taskColors).not.toMatch(/new Set\(\s*\[['"]/);
  });

  it('10. CSS transition timings use motion tokens', () => {
    const offenders: { file: string; value: string }[] = [];
    const transitionRe = /transition(?:-duration)?\s*:\s*([^;]+)/g;
    for (const file of cssFiles) {
      const text = stripComments(readFileSync(file, 'utf8'));
      let match: RegExpExecArray | null;
      while ((match = transitionRe.exec(text))) {
        if (/0\.01ms/.test(match[1])) continue;
        if (/\b\d*\.?\d+m?s\b/.test(match[1])) offenders.push({ file, value: match[1].trim() });
      }
    }
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });

  it('11. keyframes are globally neutralized for reduced motion', () => {
    const keyframeFiles = cssFiles.filter(file => /@keyframes\s+/.test(stripComments(readFileSync(file, 'utf8'))));
    const globalCss = stripComments(readFileSync(join(SRC_DIR, 'index.css'), 'utf8'));
    expect(keyframeFiles.length).toBeGreaterThan(0);
    expect(globalCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*animation-duration:\s*0\.01ms\s*!important/);
  });

  it('12. icons come from @gravity-ui/icons, the kit icon set', () => {
    const offenders = appCode.filter(file => /from ['"]lucide-react['"]/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
