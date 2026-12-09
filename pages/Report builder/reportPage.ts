// pages/Report builder/reportPage.ts
import { expect, type Locator, type Page } from '@playwright/test';

/** Colours an element shows, next to the theme colour it should use. */
export type ElementColourCheck = {
  element: string;
  property: 'background-color' | 'color';
  actual: string;
  expected: string;
  themeVariable: string;
};

/** The Report module (sidebar: Reports > Report Builder). */
export class ReportPage {
  readonly page: Page;

  readonly path = '/#/dashboard/reports';

  readonly sidebarLink: Locator;
  readonly heading: Locator;
  readonly tables: Locator;
  readonly tableHeaderCell: Locator;
  readonly tableBodyCell: Locator;

  // Toolbar
  readonly newUserButton: Locator;
  readonly searchButton: Locator;
  readonly sortButton: Locator;
  readonly filterButton: Locator;
  readonly showHideColumnsButton: Locator;

  // Tooltip that pops up for ~2 s when the module opens, then hides by itself.
  readonly searchTip: Locator;

  // New User dialog (the dialog and form controls checked for readability)
  readonly newUserDialog: Locator;
  readonly fullNameInput: Locator;
  readonly fullNameLabel: Locator;

  constructor(page: Page) {
    this.page = page;

    this.sidebarLink = page.getByRole('link', { name: 'Report Builder' });
    this.heading = page.getByRole('heading', { name: 'Reports', exact: true });
    this.tables = page.locator('table');
    this.tableHeaderCell = page.locator('table thead th').first();
    this.tableBodyCell = page.locator('table tbody td').first();

    this.newUserButton = page.getByRole('button', { name: 'New User' });
    this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
    this.sortButton = page.getByRole('button', { name: 'Sort', exact: true });
    this.filterButton = page.getByRole('button', { name: 'Filter', exact: true });
    this.showHideColumnsButton = page.getByRole('button', { name: 'Show/Hide Columns' });

    this.searchTip = page
      .getByRole('tooltip')
      .filter({ hasText: 'Type to search across all columns instantly' });

    // The page has other dialogs (the help assistant), so pick the one with the form.
    this.fullNameInput = page.getByLabel('Full Name', { exact: true });
    this.newUserDialog = page.getByRole('dialog').filter({ has: this.fullNameInput });
    this.fullNameLabel = this.newUserDialog.locator('label', { hasText: /^Full Name/ });
  }

  /**
   * Opens the module by URL as a real page load (direct open).
   * Going from one /#/... URL to another only changes the hash and does not reload the app,
   * so leave the app first.
   */
  async open() {
    await this.page.goto('about:blank');
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    await this.assertLoaded();
  }

  /** Opens the module from the sidebar (in-app navigation). */
  async openFromSidebar() {
    await this.sidebarLink.click();
    await this.assertLoaded();
  }

  async reload() {
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.assertLoaded();
  }

  async assertLoaded() {
    await expect(this.page, 'Report module URL').toHaveURL(/#\/dashboard\/reports/);
    await expect(this.newUserButton, 'Report module toolbar did not render').toBeVisible();
    await expect(this.tables.first(), 'Report module table did not render').toBeVisible();
  }

  async openNewUserDialog() {
    await this.newUserButton.click();
    await expect(this.newUserDialog, 'New User dialog did not open').toBeVisible();
  }

  /** Toolbar controls that must stay visible and usable in every theme. */
  toolbarControls(): Record<string, Locator> {
    return {
      'New User': this.newUserButton,
      Search: this.searchButton,
      Sort: this.sortButton,
      Filter: this.filterButton,
      'Show/Hide Columns': this.showHideColumnsButton,
    };
  }

  /**
   * Reads the colours of key elements and the theme colour each one should use.
   * Theme variables are resolved by the browser, so both sides are in the same rgb() format.
   * Elements that are not on the page right now (e.g. the dialog when closed) are skipped.
   */
  async readElementColours(): Promise<ElementColourCheck[]> {
    const targets: Array<[string, Locator, ElementColourCheck['property'], string]> = [
      ['page background', this.page.locator('body'), 'background-color', '--page-bg'],
      ['page text', this.page.locator('body'), 'color', '--text-main'],
      ['table header background', this.tableHeaderCell, 'background-color', '--table-head-bg'],
      ['table header text', this.tableHeaderCell, 'color', '--text-main'],
      ['table cell text', this.tableBodyCell, 'color', '--text-main'],
      ['dialog text', this.newUserDialog, 'color', '--text-main'],
      ['form label text', this.fullNameLabel, 'color', '--text-main'],
      ['form input text', this.fullNameInput, 'color', '--text-main'],
    ];

    const checks: ElementColourCheck[] = [];
    for (const [element, locator, property, themeVariable] of targets) {
      if (!(await locator.isVisible())) continue;
      const actual = await locator.evaluate(
        (el, prop) => getComputedStyle(el).getPropertyValue(prop),
        property,
      );
      const expected = await this.page.evaluate(
        ({ prop, variable }) => {
          const probe = document.createElement('div');
          probe.style.setProperty(prop, `var(${variable})`);
          document.body.appendChild(probe);
          const value = getComputedStyle(probe).getPropertyValue(prop);
          probe.remove();
          return value;
        },
        { prop: property, variable: themeVariable },
      );
      checks.push({ element, property, actual, expected, themeVariable });
    }
    return checks;
  }
}
