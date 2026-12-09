import { chromium, type FullConfig } from '@playwright/test';
import { LoginPage } from './pages/login_validation/login';
import { saveSessionStorage } from './utils/sessionStorage';
import { log } from 'node:console';

async function globalSetup(config: FullConfig) {
  // Log in once in a headless browser.
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const login = new LoginPage(page);

  await login.navigateToLoginPage();
  await login.assert_navigateToHomePage();
  await login.assertsigninButtonIsDisabled();
  await login.enterUsername();
  await login.enterPassword();
  await login.clickRememberMeCheckbox();
  await login.assertsigninButtonIsEnabled();
  await login.clickSigninButton();
  await login.dashvoard_assertion();

  console.log('Login successful, saving authenticated session state...');

  // Wait for post-login redirect away from /login
  await page.waitForURL((url) => !url.hash.includes('/login'));

  // Save authenticated session state.
  // storageState() keeps cookies + localStorage; the login itself is in sessionStorage,
  // so that is saved separately.
  await page.context().storageState({ path: 'playwright/.auth/user.json' });
  await saveSessionStorage(page);
  await browser.close();
}

export default globalSetup;