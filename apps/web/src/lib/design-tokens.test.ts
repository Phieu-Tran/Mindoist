import { describe, expect, it } from 'vitest';
import sharedTokens from '@mindoist/design-tokens/web.css?raw';
import appStyles from '../index.css?raw';

describe('design token ownership', () => {
  it("takes the theme from HeroUI and the kit, with no accent presets of its own", () => {
    expect(appStyles).toContain("@import \"@heroui/styles\"");
    expect(appStyles).toContain("@import \"./ui/kit.css\"");
    expect(appStyles).not.toMatch(/data-accent=/);
  });

  it('publishes explicit priority, project, provider and calendar roles', () => {
    expect(sharedTokens).toContain('--color-priority-p3:');
    expect(sharedTokens).toContain('--color-project-indigo:');
    expect(sharedTokens).toContain('--color-provider-google:');
    expect(sharedTokens).toContain('--calendar-time-block-accent:');
    expect(sharedTokens).toContain('--calendar-deadline-accent:');
  });
});
