// tests/createUser.spec.ts
import { test, expect } from '@playwright/test';
import { CreateUserPage } from '../../pages/Report builder/createUser';
import { DEFAULT_DROPDOWN_VALUES, generateUserData } from '../../utils/test-data';
import { restoreSessionStorage } from '../../utils/sessionStorage';

// Page that has the "New User" button.
const USERS_PAGE_PATH = '/#/dashboard/reports';

test.describe.serial('Create User', () => {
  // Reuse the session saved by global-setup, so no test logs in again.
  test.use({ storageState: 'playwright/.auth/user.json' });

  let createUser: CreateUserPage;

  test.beforeEach(async ({ page }) => {
    // Put back the login sessionStorage saved by global-setup (must be before goto).
    await restoreSessionStorage(page.context());

    createUser = new CreateUserPage(page);
    // Don't wait for the full "load" event (the stage page sometimes stalls on it);
    // the button check below waits for the app itself.
    await page.goto(USERS_PAGE_PATH, { waitUntil: 'domcontentloaded' });
    await expect(createUser.newUserButton).toBeVisible();
  });

  test('opens the create user form', async () => {
    await createUser.clickNewUserButton();
    await createUser.assertCreateUserFormIsVisible();
  });

  test('fills the required fields with random data', async () => {
    const user = generateUserData();

    await createUser.clickNewUserButton();
    await createUser.assertCreateUserFormIsVisible();

    await createUser.enterFullName(user.fullName);
    await createUser.enterUsername(user.username);
    await createUser.enterEmail(user.email);
    await createUser.enterPhoneNumber(user.phoneNumber);

    await expect(createUser.fullNameInput).toHaveValue(user.fullName);
    await expect(createUser.usernameInput).toHaveValue(user.username);
    await expect(createUser.emailInput).toHaveValue(user.email);
    await expect(createUser.phoneNumberInput).toHaveValue(user.phoneNumber);
  });

  test('shows the default dropdown values', async () => {
    await createUser.clickNewUserButton();
    await createUser.assertCreateUserFormIsVisible();

    await expect(createUser.departmentDropdown).toBeVisible();
    await expect(createUser.roleDropdown).toBeVisible();
    await expect(createUser.statusDropdown).toBeVisible();
    await expect(createUser.titleDropdown).toBeVisible();
    await expect(createUser.territoryDropdown).toBeVisible();
  });

  test('fills the whole form', async () => {
    const user = generateUserData(DEFAULT_DROPDOWN_VALUES);

    await createUser.fillCreateUserForm(user);

    await expect(createUser.fullNameInput).toHaveValue(user.fullName);
    await expect(createUser.emailInput).toHaveValue(user.email);
    await expect(createUser.continentInput).toHaveValue(user.continent);
    await expect(createUser.countryInput).toHaveValue(user.country);
    await expect(createUser.stateInput).toHaveValue(user.state);
  });
});
