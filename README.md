# Theme Report Playwright Project

This project contains Playwright end-to-end tests for a web application. The tests cover:

- login validation and a successful authenticated session;
- consistency of theme presets and light/dark mode across the Dashboard and Report module;
- theme behaviour during refresh, navigation and direct URL/new-tab access;
- Create User form fields and dropdowns;
- colour contrast and theme colour usage.

The detailed Task 1 exploration notes, scenario coverage, results and defect findings are in [docs/THEME_TESTING.md](docs/THEME_TESTING.md).

## Technology and requirements

- Node.js 20 or newer (required by `@playwright/test`)
- npm or pnpm
- Chromium
- A runnable staging or test environment
- A valid test account with access to the application

The project does not start or bundle the application itself. It runs against the URL supplied in `BASE_URL`.

## Dependencies

All direct dependencies are development dependencies in [package.json](package.json).

| Package | Declared version | Use in this project |
| --- | --- | --- |
| `@playwright/test` | `^1.65.2` | Test runner, Chromium browser automation, fixtures, assertions and Playwright configuration |
| `playwright` | `^1.65.2` | Direct Playwright package dependency, also required for editor tooling to resolve the test runner CLI |
| `playwright-core` | `^1.65.2` | Browser automation core; exposed directly so the editor test server can resolve it with pnpm's isolated dependency layout |
| `typescript` | `^7.0.2` | Strict TypeScript source checking and compilation |
| `@types/node` | `^26.6.11` | Node.js type declarations used by the configuration and utilities |
| `dotenv` | `^18.0.10` | Loads `.env` variables for local test runs |
| `@faker-js/faker` | `^10.6.0` | Generates names, usernames, email addresses and phone numbers for Create User tests |
| `@axe-core/playwright` | `^4.14.1` | Runs axe accessibility checks, including WCAG colour-contrast checks |

Additional packages used internally by these dependencies include `axe-core`, `undici-types` and TypeScript platform packages. They are resolved by the package manager and should not be added manually.

The project provides both npm and pnpm lock files:

- [package-lock.json](package-lock.json) for npm
- [pnpm-lock.yaml](pnpm-lock.yaml) for pnpm

Use one package manager consistently. The GitHub Actions workflow uses pnpm.

## Setup

### 1. Install dependencies

Using npm:

```bash
npm install
npx playwright install chromium
npx playwright install-deps
```

Using pnpm:

```bash
pnpm install
pnpm exec playwright install chromium
pnpm exec playwright install-deps
```

On a local Linux machine, `playwright install-deps` may require administrator permissions.

### 2. Configure the environment

Copy the template:

```bash
cp .env.example .env
```

Set all required values in `.env`:

```env
BASE_URL=https://your-staging-url
CUSTOMER_EMAIL=your-test-account@example.com
CUSTOMER_PASSWORD=your-test-password
```

- `BASE_URL` is the application URL without assumptions about a particular route.
- `CUSTOMER_EMAIL` and `CUSTOMER_PASSWORD` are read for login tests and global setup.
- `.env` is ignored by Git.

[playwright.config.ts](playwright.config.ts) loads `.env` and throws a clear configuration error if one of these variables is missing.

For GitHub Actions, add `BASE_URL`, `CUSTOMER_EMAIL` and `CUSTOMER_PASSWORD` as repository secrets.

## Available scripts

Scripts are declared in [package.json](package.json).

| npm script | pnpm command | Purpose |
| --- | --- | --- |
| `npm test` | `pnpm test` | Run the complete Playwright suite |
| `npm run test:headed` | `pnpm test:headed` | Run tests with a visible Chromium window |
| `npm run test:list` | `pnpm test:list` | List discovered tests without running them |
| `npm run typecheck` | `pnpm typecheck` | Run `tsc --noEmit` with strict TypeScript settings |

Alternative direct commands:

```bash
npx playwright test
npx playwright test --headed
npx playwright test --list
npx tsc --noEmit
```

## Running tests

Run all tests:

```bash
npm test
# or
pnpm test
```

Run only one spec:

```bash
npx playwright test "tests/Report builder/theme.spec.ts"
npx playwright test "tests/Report builder/createUser.spec.ts"
npx playwright test "tests/login_validation/login.spec.ts"
```

Run a headed browser:

```bash
npm run test:headed
# or
pnpm test:headed
```

Run type checking:

```bash
npm run typecheck
# or
pnpm typecheck
```

## Playwright configuration

[playwright.config.ts](playwright.config.ts) configures the suite as follows:

- test directory: `./tests`
- browser: Chromium desktop
- default mode: headless
- fully parallel test execution
- CI workers: one
- CI retries: two
- local retries: none
- global setup: login once before the suite
- list and HTML reporters
- screenshots, traces and videos retained on failure

Firefox and WebKit projects exist in the configuration as commented examples but are not enabled.

## Authentication and browser state

[global-setup.ts](global-setup.ts) launches Chromium, opens the login page and signs in using `CUSTOMER_EMAIL` and `CUSTOMER_PASSWORD`.

It saves the authenticated state in:

- `playwright/.auth/user.json` for cookies and localStorage
- `playwright/.auth/session.json` for sessionStorage

Playwright's `storageState()` does not preserve sessionStorage. [utils/sessionStorage.ts](utils/sessionStorage.ts) restores the saved sessionStorage through an init script before tests navigate to the application.

These generated authentication files are ignored by Git and must not be committed.

Login validation tests deliberately start with an empty browser session. Theme and Create User tests reuse the global setup session.

## Test evidence

On a failed test, Playwright can retain:

- a screenshot;
- a Playwright trace;
- a video recording;
- additional attachments created by the test.

Open the HTML report:

```bash
npx playwright show-report
# or
pnpm exec playwright show-report
```

Generated reports and failure files are written to:

- `playwright-report/`
- `test-results/`

Both directories are ignored by Git.

## Project structure

- [playwright.config.ts](playwright.config.ts) - test discovery, browser projects, reporters and failure evidence
- [global-setup.ts](global-setup.ts) - signs in once and saves authenticated browser state
- [tsconfig.json](tsconfig.json) - strict ES2022, NodeNext TypeScript configuration
- [.env.example](.env.example) - environment variable template
- [tests/login_validation/login.spec.ts](tests/login_validation/login.spec.ts) - login form validation
- [tests/Report builder/theme.spec.ts](tests/Report builder/theme.spec.ts) - theme scenarios TH-01 to TH-08
- [tests/Report builder/createUser.spec.ts](tests/Report builder/createUser.spec.ts) - Create User form scenarios
- [pages/login_validation/login.ts](pages/login_validation/login.ts) - login page object
- [pages/theme/themePage.ts](pages/theme/themePage.ts) - Dashboard theme page object
- [pages/Report builder/reportPage.ts](pages/Report builder/reportPage.ts) - Report module page object
- [pages/Report builder/createUser.ts](pages/Report builder/createUser.ts) - Create User page object
- [fixture/base.fixture.ts](fixture/base.fixture.ts) - reusable login page fixture
- [utils/test-data.ts](utils/test-data.ts) - credentials, themes, presets and Faker data helpers
- [utils/sessionStorage.ts](utils/sessionStorage.ts) - save and restore sessionStorage
- [docs/THEME_TESTING.md](docs/THEME_TESTING.md) - exploration and test-result documentation
- [.github/workflows/playwright.yml](.github/workflows/playwright.yml) - CI setup and test execution

## GitHub Actions

The workflow at [.github/workflows/playwright.yml](.github/workflows/playwright.yml) runs on pushes and pull requests targeting `main` or `master`.

It:

1. checks out the repository;
2. installs Node.js;
3. installs pnpm and project dependencies;
4. installs Chromium and OS dependencies;
5. runs the complete Playwright suite using repository secrets;
6. uploads `playwright-report/` after every run;
7. uploads `test-results/` when tests fail.
# theme-report-assignment-pavan-marathe
