// utils/sessionStorage.ts
// The app keeps its login in sessionStorage, which Playwright's storageState()
// does not save. These helpers save it after login and put it back in each test.
import fs from 'fs';
import path from 'path';
import type { BrowserContext, Page } from '@playwright/test';

export const SESSION_STORAGE_FILE = 'playwright/.auth/session.json';

type SavedSession = { origin: string; items: Record<string, string> };

/** Call after login: writes the page's sessionStorage to a file. */
export async function saveSessionStorage(page: Page, file = SESSION_STORAGE_FILE) {
  const saved: SavedSession = await page.evaluate(() => ({
    origin: window.location.origin,
    items: { ...sessionStorage },
  }));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(saved, null, 2));
}

/** Call before the first page.goto(): restores sessionStorage on every page load. */
export async function restoreSessionStorage(context: BrowserContext, file = SESSION_STORAGE_FILE) {
  if (!fs.existsSync(file)) {
    throw new Error(`${file} not found. Run the global setup (login) first.`);
  }
  const saved: SavedSession = JSON.parse(fs.readFileSync(file, 'utf-8'));

  await context.addInitScript(({ origin, items }) => {
    if (window.location.origin !== origin) return;
    for (const [key, value] of Object.entries(items)) {
      window.sessionStorage.setItem(key, value);
    }
  }, saved);
}
