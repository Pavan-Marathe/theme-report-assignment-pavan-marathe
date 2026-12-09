// tests/login.spec.ts
// Login form validation, ending with a successful login.
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/login_validation/login';
import { INVALID_LOGIN_VALUES, LOGIN_MESSAGES, validCredentials } from '../../utils/test-data';

test.describe('Login validation', () => {
  // These tests need a logged-out browser, so don't load the saved session.
  test.use({ storageState: { cookies: [], origins: [] } });

  let login: LoginPage;
  const { email, password } = validCredentials();

  test.beforeEach(async ({ page }) => {
    login = new LoginPage(page);
    await login.navigateToLoginPage();
    await login.assert_navigateToHomePage();
  });

  test('Sign in is disabled while both fields are empty', async () => {
    await login.assertsigninButtonIsDisabled();
  });

  test('Sign in is disabled when only the email is filled', async () => {
    await login.fillCredentials(email, '');
    await login.assertsigninButtonIsDisabled();
  });

  test('Sign in is disabled when only the password is filled', async () => {
    await login.fillCredentials('', password);
    await login.assertsigninButtonIsDisabled();
  });

  test('email without "@" is blocked by the browser', async () => {
    await login.submitCredentials(INVALID_LOGIN_VALUES.emailWithoutAt, INVALID_LOGIN_VALUES.anyPassword);

    expect(await login.emailValidationMessage(), 'browser validation message').toMatch(
      LOGIN_MESSAGES.missingAt,
    );
    await login.expectStillOnLoginPage();
  });

  test('wrong password shows an error', async () => {
    await login.submitCredentials(email, `${password}x`);
    await login.expectLoginRejected(LOGIN_MESSAGES.incorrectCredentials);
  });

  test('unknown email shows an error', async () => {
    await login.submitCredentials(INVALID_LOGIN_VALUES.unknownEmail, password);
    await login.expectLoginRejected(LOGIN_MESSAGES.incorrectCredentials);
  });

  test('password with a trailing space shows an error', async () => {
    await login.submitCredentials(email, `${password} `);
    await login.expectLoginRejected(LOGIN_MESSAGES.incorrectCredentials);
  });

  test('email with a trailing space shows an error', async () => {
    // Required behaviour: an email with a trailing space is rejected.
    // Current app: the email field (type="email") drops the space and logs in, so this test fails.
    await login.submitCredentials(`${email} `, password);
    await login.expectLoginRejected(LOGIN_MESSAGES.incorrectCredentials);
  });

  test('valid email and password log in successfully', async () => {
    await login.fillCredentials(email, password);
    await login.clickRememberMeCheckbox();
    await login.assertsigninButtonIsEnabled();
    await login.clickSigninButton();

    await login.expectLoggedIn();
  });
});
