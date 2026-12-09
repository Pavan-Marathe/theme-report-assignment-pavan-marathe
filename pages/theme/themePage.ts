// pages/theme/themePage.ts
import { expect, type Locator, type Page } from '@playwright/test';
import {
  CARD_BACKGROUND,
  THEME_STORAGE_KEY,
  type ThemeChoice,
  type ThemeMode,
  type ThemePreset,
} from '../../utils/test-data';

/**
 * Changing and reading the app theme.
 * Theme = a colour preset (Theme Studio) + a mode (light / dark).
 * The app applies it on <html data-theme-mode="..."> and as CSS variables (--primary, --bg-card),
 * and saves it in localStorage, with no server request.
 */
export class ThemePage {
  readonly page: Page;

  readonly dashboardPath = '/#/dashboard/overview';

  // Header
  readonly modeToggle: Locator;

  // Sidebar
  readonly themeStudioLink: Locator;

  // Theme Studio
  readonly themeSettingsSection: Locator;
  readonly presetsTab: Locator;

  constructor(page: Page) {
    this.page = page;

    // Label changes with the mode: "Switch to Dark Mode" / "Switch to Light Mode".
    this.modeToggle = page.getByRole('button', { name: /^Switch to (Dark|Light) Mode$/ });

    this.themeStudioLink = page.getByRole('link', { name: 'Theme Studio' });

    this.themeSettingsSection = page.getByText('Theme Settings').first();
    this.presetsTab = page.getByRole('button', { name: 'Ready-made colour themes.' });
  }

  /** A preset tile in Theme Studio, e.g. title="Ocean Teal — applies this colour palette". */
  presetTile(preset: ThemePreset): Locator {
    return this.page.locator(`[title^="${preset.name} —"]`);
  }

  // ---------- Navigation ----------

  /**
   * Opens the Dashboard as a real page load. Going from one /#/... URL to another only changes
   * the hash and does not reload the app, so leave the app first.
   */
  async openDashboard() {
    await this.page.goto('about:blank');
    await this.page.goto(this.dashboardPath, { waitUntil: 'domcontentloaded' });
    await expect(this.modeToggle).toBeVisible();
  }

  async openThemeStudio() {
    await this.themeStudioLink.click();
    await expect(this.page).toHaveURL(/themeStudio=true/);
    await expect(this.themeSettingsSection).toBeVisible();
  }

  // ---------- Actions ----------

  /** Switches light/dark with the header button, only if not already in that mode. */
  async switchMode(mode: ThemeMode) {
    if ((await this.getMode()) !== mode) {
      await this.modeToggle.click();
    }
    await this.expectMode(mode);
  }

  /** Picks a colour preset in Theme Studio (opens Theme Studio from the sidebar). */
  async selectPreset(preset: ThemePreset) {
    await this.openThemeStudio();
    const tile = this.presetTile(preset);
    if (!(await tile.isVisible())) {
      await this.themeSettingsSection.click(); // section starts collapsed
    }
    await tile.click();
    await this.expectPreset(preset);
  }

  /** Picks the preset in Theme Studio, then the mode from the Dashboard header. */
  async applyTheme(choice: ThemeChoice) {
    await this.selectPreset(choice.preset);
    await this.openDashboard();
    await this.switchMode(choice.mode);
    await this.expectTheme(choice);
  }

  /** Removes the saved theme, so the next page load shows the default theme. */
  async clearSavedTheme() {
    await this.page.evaluate((key) => localStorage.removeItem(key), THEME_STORAGE_KEY);
  }

  /** Writes a raw saved preference (for negative cases). Takes effect on the next page load. */
  async writeSavedThemeRaw(value: string) {
    await this.page.evaluate(
      ({ key, raw }) => localStorage.setItem(key, raw),
      { key: THEME_STORAGE_KEY, raw: value },
    );
  }

  /** Makes the browser refuse to save the theme (like a full storage quota), from the next load. */
  async blockSavingTheme() {
    await this.page.addInitScript((key) => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === key) throw new DOMException('Quota exceeded', 'QuotaExceededError');
        return original.call(this, k, v);
      };
    }, THEME_STORAGE_KEY);
  }

  // ---------- Reading the theme ----------

  async getMode(): Promise<string | null> {
    return this.page.locator('html').getAttribute('data-theme-mode');
  }

  async getCssVariable(name: string): Promise<string> {
    return this.page.evaluate(
      (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
      name,
    );
  }

  /** presetId and mode the app has saved, or null if nothing is saved. */
  async getSavedTheme(): Promise<{ presetId: string; mode: string } | null> {
    return this.page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      try {
        const settings = JSON.parse(raw).state.settings;
        return { presetId: settings.presetId, mode: settings.mode };
      } catch {
        return null; // corrupt value
      }
    }, THEME_STORAGE_KEY);
  }

  /** The visible theme values, to compare one page with another. */
  async captureAppliedTheme(): Promise<AppliedTheme> {
    return {
      mode: await this.getMode(),
      primary: await this.getCssVariable('--primary'),
      cardBackground: await this.getCssVariable('--bg-card'),
      pageBackground: await this.getCssVariable('--page-bg'),
      textColour: await this.getCssVariable('--text-main'),
    };
  }

  // ---------- Assertions ----------

  async expectMode(mode: ThemeMode) {
    await expect(this.page.locator('html'), `page should be in ${mode} mode`).toHaveAttribute(
      'data-theme-mode',
      mode,
    );
    await expect
      .poll(() => this.getCssVariable('--bg-card'), {
        message: `card background should be the ${mode}-mode colour`,
      })
      .toBe(CARD_BACKGROUND[mode]);
    // The toggle offers the opposite mode.
    await expect(
      this.modeToggle,
      `header toggle should offer the opposite of ${mode} mode`,
    ).toHaveAccessibleName(mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }

  /** Checks the preset colour. Preset colours are defined for light mode. */
  async expectPreset(preset: ThemePreset) {
    await expect
      .poll(() => this.getCssVariable('--primary'), {
        message: `primary colour should be the ${preset.name} preset colour`,
      })
      .toBe(preset.primary);
  }

  /** Checks that the applied theme is the expected one and that it is saved. */
  async expectTheme(theme: { preset: ThemePreset; mode: ThemeMode }) {
    await this.expectMode(theme.mode);
    if (theme.mode === 'light') {
      await this.expectPreset(theme.preset);
    }
    await expect
      .poll(() => this.getSavedTheme(), {
        message: `saved preference should be ${theme.preset.name} / ${theme.mode}`,
      })
      .toEqual({ presetId: theme.preset.id, mode: theme.mode });
  }

  /** Checks that this page shows exactly the same theme as captured elsewhere. */
  async expectSameThemeAs(expected: AppliedTheme, where: string) {
    await expect
      .poll(() => this.captureAppliedTheme(), {
        message: `${where} should show the same theme as before`,
      })
      .toEqual(expected);
  }
}

export type AppliedTheme = {
  mode: string | null;
  primary: string;
  cardBackground: string;
  pageBackground: string;
  textColour: string;
};
