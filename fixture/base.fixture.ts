// fixtures/base.fixture.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login_validation/login';
// Import any other pages here, e.g.:
// import { DashboardPage } from '../pages/dashboard/dashboard';

type MyFixtures = {
  loginPage: LoginPage;
  // dashboardPage: DashboardPage;
};

export const test = base.extend<MyFixtures>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },

  // Example for your main app pages (already authenticated via storageState):
  // dashboardPage: async ({ page }, use) => {
  //   const dashboardPage = new DashboardPage(page);
  //   await page.goto('/#/dashboard');
  //   await use(dashboardPage);
  // },
});

export { expect } from '@playwright/test';