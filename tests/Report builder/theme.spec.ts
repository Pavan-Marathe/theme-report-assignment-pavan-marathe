// tests/theme.spec.ts
// Theme consistency between the Dashboard and the Report module.
// Covers Task 1 (baseline record) and scenarios TH-01 to TH-08. See docs/THEME_TESTING.md.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ThemePage } from '../../pages/theme/themePage';
import { ReportPage } from '../../pages/Report builder/reportPage';
import { restoreSessionStorage } from '../../utils/sessionStorage';
import {
  DEFAULT_THEME,
  THEMES_TO_CHECK,
  UNSUPPORTED_SAVED_THEMES,
  type ThemeChoice,
} from '../../utils/test-data';

const label = (choice: ThemeChoice) => `${choice.preset.name} / ${choice.mode}`;

/** Text that fails WCAG AA colour contrast (4.5:1), as `"text" (ratio:1)` lines. */
async function lowContrastText(page: Page, onlyInside?: string): Promise<string[]> {
  let axe = new AxeBuilder({ page }).withRules(['color-contrast']);
  if (onlyInside) axe = axe.include(onlyInside);
  const results = await axe.analyze();
  return results.violations.flatMap((violation) =>
    violation.nodes.map((node) => {
      const text = node.html.replace(/<[^>]+>/g, '').trim();
      return `"${text}" (${node.any[0]?.data?.contrastRatio}:1)`;
    }),
  );
}

test.describe('Theme: Dashboard and Report module', () => {
  // Reuse the session saved by global-setup, so no test logs in again.
  test.use({ storageState: 'playwright/.auth/user.json' });

  let theme: ThemePage;
  let report: ReportPage;

  test.beforeEach(async ({ page }) => {
    await restoreSessionStorage(page.context());
    theme = new ThemePage(page);
    report = new ReportPage(page);

    // Each test gets a new browser context, so it always starts from the default theme.
    await theme.openDashboard();
    await theme.expectMode(DEFAULT_THEME.mode);
    await theme.expectPreset(DEFAULT_THEME.preset);
  });

  test('Task 1: record the initial appearance of the Report module', async ({ page }, testInfo) => {
    await report.open();
    await theme.expectMode(DEFAULT_THEME.mode);
    await theme.expectPreset(DEFAULT_THEME.preset);

    const applied = await theme.captureAppliedTheme();
    const elements = await report.readElementColours();
    await testInfo.attach('initial-theme.json', {
      body: JSON.stringify({ applied, elements }, null, 2),
      contentType: 'application/json',
    });
    await testInfo.attach('initial-report-module.png', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });

  test('TH-01: change theme from Dashboard', async () => {
    await test.step('pick a colour preset in Theme Studio', async () => {
      await theme.selectPreset(THEMES_TO_CHECK[0].preset);
      await theme.expectTheme({ preset: THEMES_TO_CHECK[0].preset, mode: 'light' });
    });

    await test.step('switch mode from the Dashboard header', async () => {
      await theme.openDashboard();
      await theme.switchMode('dark');
      await theme.expectTheme({ preset: THEMES_TO_CHECK[0].preset, mode: 'dark' });
    });
  });

  // TH-02 to TH-04 run once per theme, to "repeat the checks with another theme".
  for (const choice of THEMES_TO_CHECK) {
    test(`TH-02: Report module reflects the theme chosen on Dashboard (${label(choice)})`, async () => {
      await theme.applyTheme(choice);
      const onDashboard = await theme.captureAppliedTheme();

      await report.openFromSidebar();

      await theme.expectTheme(choice);
      await theme.expectSameThemeAs(onDashboard, 'Report module');
    });

    test(`TH-03: theme stays the same after refreshing Report module (${label(choice)})`, async () => {
      await theme.applyTheme(choice);
      await report.openFromSidebar();
      const beforeRefresh = await theme.captureAppliedTheme();

      await report.reload();

      await theme.expectTheme(choice);
      await theme.expectSameThemeAs(beforeRefresh, 'Report module after refresh');
    });

    test(`TH-04: theme stays the same going Dashboard → Report → Dashboard (${label(choice)})`, async ({
      page,
    }) => {
      await theme.applyTheme(choice);
      const onDashboard = await theme.captureAppliedTheme();

      await report.openFromSidebar();
      await theme.expectSameThemeAs(onDashboard, 'Report module');

      await page.getByRole('link', { name: 'Dashboard' }).first().click();
      await expect(page, 'back on Dashboard').toHaveURL(/#\/dashboard\/overview/);
      await theme.expectSameThemeAs(onDashboard, 'Dashboard after returning from Report module');
      await theme.expectTheme(choice);
    });
  }

  test('TH-05: changing the theme again shows the latest choice in Report module', async () => {
    const [second, first] = THEMES_TO_CHECK;

    await test.step(`first choice: ${label(first)}`, async () => {
      await theme.applyTheme(first);
      await report.openFromSidebar();
      await theme.expectTheme(first);
    });

    await test.step(`second choice: ${label(second)}`, async () => {
      await theme.openDashboard();
      await theme.applyTheme(second);
    });

    await test.step('reopen Report module', async () => {
      await report.openFromSidebar();
      await theme.expectTheme(second);
    });
  });

  test('TH-06: Report module opened directly or in a new tab shows the saved theme', async ({
    context,
  }) => {
    // No written preference rule was provided. Exploration showed the preference is saved per
    // browser (localStorage), so a direct open or a new tab shows the latest saved theme.
    test.info().annotations.push({
      type: 'observed rule',
      description: 'Theme preference is per browser (localStorage); any tab shows the latest saved theme.',
    });

    const choice = THEMES_TO_CHECK[0];
    await theme.applyTheme(choice);
    const chosen = await theme.captureAppliedTheme();

    await test.step('direct URL in the same tab (full page load)', async () => {
      await report.open();
      await theme.expectTheme(choice);
      await theme.expectSameThemeAs(chosen, 'Report module opened by URL');
    });

    await test.step('direct URL in a new tab', async () => {
      const newTab = await context.newPage();
      const themeInNewTab = new ThemePage(newTab);
      await new ReportPage(newTab).open();
      await themeInNewTab.expectTheme(choice);
      await themeInNewTab.expectSameThemeAs(chosen, 'Report module in a new tab');
      await newTab.close();
    });
  });

  for (const mode of ['light', 'dark'] as const) {
    test(`TH-07: Report module stays readable and usable in ${mode} mode`, async ({ page }) => {
      await theme.switchMode(mode);
      await report.openFromSidebar();

      await test.step('search tip (shown briefly on open) meets WCAG AA contrast', async () => {
        await expect(report.searchTip, 'search tip should pop up when the module opens').toBeVisible();
        expect
          .soft(await lowContrastText(page, '[role="tooltip"]'), 'text below 4.5:1 contrast in the search tip')
          .toEqual([]);
        // Let it hide, so the page check below is the same on every run.
        await expect(report.searchTip, 'search tip should hide by itself').toBeHidden({ timeout: 10_000 });
      });

      await test.step('page, table and toolbar controls are visible and usable', async () => {
        await expect(report.heading, 'page heading').toBeVisible();
        await expect(report.tables.first(), 'report table').toBeVisible();
        for (const [name, control] of Object.entries(report.toolbarControls())) {
          await expect(control, `"${name}" button visible`).toBeVisible();
          await expect(control, `"${name}" button enabled`).toBeEnabled();
        }
      });

      await test.step('backgrounds, text and table use the theme colours', async () => {
        const checks = await report.readElementColours();
        expect(checks.map((c) => c.element), 'elements found to check').toEqual(
          expect.arrayContaining(['page background', 'page text', 'table header background', 'table cell text']),
        );
        for (const check of checks) {
          expect
            .soft(check.actual, `${check.element} should use ${check.themeVariable} in ${mode} mode`)
            .toBe(check.expected);
        }
      });

      await test.step('page text meets WCAG AA contrast', async () => {
        expect.soft(await lowContrastText(page), 'text below 4.5:1 contrast on the page').toEqual([]);
      });

      await test.step('dialog and form controls use the theme and stay readable', async () => {
        await report.openNewUserDialog();
        await expect(report.fullNameInput, 'form input usable').toBeEditable();
        const checks = await report.readElementColours();
        expect(checks.map((c) => c.element), 'dialog elements found to check').toEqual(
          expect.arrayContaining(['dialog text', 'form label text', 'form input text']),
        );
        for (const check of checks) {
          expect
            .soft(check.actual, `${check.element} should use ${check.themeVariable} in ${mode} mode`)
            .toBe(check.expected);
        }
        expect
          .soft(await lowContrastText(page, '[role="dialog"]'), 'text below 4.5:1 contrast in dialogs')
          .toEqual([]);
      });
    });
  }

  test('TH-08a: a corrupt saved preference falls back to the default theme', async () => {
    await theme.writeSavedThemeRaw(UNSUPPORTED_SAVED_THEMES.corruptJson);

    await report.open();

    await theme.expectMode(DEFAULT_THEME.mode);
    await theme.expectPreset(DEFAULT_THEME.preset);
  });

  test('TH-08b: an unsupported preset falls back to the default colours', async () => {
    await theme.writeSavedThemeRaw(UNSUPPORTED_SAVED_THEMES.unknownPreset);

    await report.open();

    await theme.expectMode(DEFAULT_THEME.mode);
    await theme.expectPreset(DEFAULT_THEME.preset);
  });

  test('TH-08c: an unsupported mode does not break the Report module', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await theme.writeSavedThemeRaw(UNSUPPORTED_SAVED_THEMES.unknownMode);
    await page.goto('about:blank');
    await page.goto(report.path, { waitUntil: 'domcontentloaded' });

    // Expected: the app falls back to a supported mode and stays usable.
    await expect(
      report.newUserButton,
      `Report module should render with saved mode "purple"; uncaught errors: ${pageErrors.join(' | ') || 'none'}`,
    ).toBeVisible({ timeout: 15_000 });
    await theme.expectMode(DEFAULT_THEME.mode);
  });

  test('TH-08d: a theme change that cannot be saved leaves no inconsistent state', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await theme.blockSavingTheme();
    await theme.openDashboard();

    await test.step('toggle: the page and the toggle agree on the mode', async () => {
      await theme.modeToggle.click();
      await theme.expectMode('dark');
      expect(await theme.getSavedTheme(), 'nothing should have been saved').toBeNull();
    });

    await test.step('after a full reload: back to the last saved theme, still consistent', async () => {
      await report.open();
      await theme.expectMode(DEFAULT_THEME.mode);
      await theme.expectPreset(DEFAULT_THEME.preset);
    });

    // Not part of the expected result, but worth reporting: the app does not catch the error.
    if (pageErrors.length) {
      test.info().annotations.push({
        type: 'finding',
        description: `Uncaught error when saving the theme fails: ${pageErrors.join(' | ')}`,
      });
    }
  });
});
