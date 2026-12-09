# Theme consistency: Dashboard and Report module

Exploration notes (Task 1), how each scenario is automated (Tasks 2–3), results, and defects found.
Application: the staging URL in `BASE_URL`, signed in with the account in `.env`.

## 1. Exploration (Task 1)

### Theme settings and supported options

A theme has two parts, and both apply immediately. There is no Save or Apply step.

| Part | Options | Where to change it |
| --- | --- | --- |
| Colour preset | Corporate Blue, Emerald (default), Indigo Violet, Graphite, Ocean Teal, Amber | Sidebar **Theme Studio** → **Theme Settings** (collapsed at first) → **Presets** |
| Mode | Light (default), Dark | Header button **Switch to Dark Mode** / **Switch to Light Mode**, or Theme Studio → **Mode** |

Theme Studio also has Colour, Typography, Cards, Tables, Surface & Shape, Notifications and Login Screen settings, plus **My Themes** and **Reset to defaults**. These are out of scope here (see section 4).

Theme Studio opens over the current page as `…?themeStudio=true`, for example `#/dashboard/overview?themeStudio=true`.

### How the theme is applied

- `<html data-theme-mode="light|dark">` on the page.
- CSS variables on `<html>`, for example `--primary`, `--bg-card`, `--page-bg`, `--text-main` and `--table-head-bg`. Page elements take their colours from these variables.
- Each preset's `--primary` colour in light mode: Corporate Blue `#4F6BFF`, Emerald `#10B981`, Indigo Violet `#A97BFF`, Graphite `#455a64`, Ocean Teal `#00838f`, Amber `#e65100`.
- Card background `--bg-card`: light `#ffffff`, dark `#212121`.

### How the preference is persisted

- In the browser only, as localStorage key `omnieye-theme-studio`. It holds `state.settings.presetId` and `state.settings.mode`, along with the other Theme Studio settings.
- Changing the theme sends **no request to the server**. It is therefore saved per browser profile, not per user account.
- Login is kept in **sessionStorage** (`omnieye_auth_*`). Playwright's `storageState()` does not save sessionStorage, so `global-setup.ts` saves it separately, and each test restores it (`utils/sessionStorage.ts`).

### Report module: initial appearance

- Path: sidebar **Reports → Report Builder**, which opens `#/dashboard/reports`.
- Contents: heading "Reports"; toolbar with **New User**, View, **Search**, **Sort**, **Filter**, **Show/Hide Columns**, List/Grid view, More actions; a data table; the **New User** dialog with text inputs and dropdowns.
- With a fresh profile it shows the Emerald preset in light mode: white page and card background, dark text (`rgba(0,0,0,0.92)`), and a light green table header (`rgba(46,230,166,0.14)`).
- A "💡 Search tip" tooltip pops up for about 2 seconds after the module opens, then hides by itself.
- The test "Task 1: record the initial appearance" attaches a full-page screenshot and the measured colours to the HTML report on every run.

### Workflow automated

1. Log in once (`global-setup.ts`), then save cookies, localStorage and sessionStorage.
2. Each test starts in a new browser context, so it begins from the default theme.
3. Pick a preset in Theme Studio, then switch the mode in the Dashboard header.
4. Open the Report module, refresh, navigate back and forth, or open it in a new tab, and compare the applied theme each time.

### Assumptions and unclear requirements

| # | Point | How it was handled |
| --- | --- | --- |
| 1 | "Theme" is not defined: light/dark only, or presets as well? | Both are tested, since both are user-facing theme controls. |
| 2 | TH-06 refers to "documented application preference rules", but no such document was provided. | The rule was observed rather than assumed: the preference lives in localStorage, so a direct open or a new tab in the same browser shows the latest saved theme. The test records this as an "observed rule" annotation. Should the preference follow the **user account** across browsers or devices? That needs confirming; the current behaviour is per browser. |
| 3 | TH-08: theme changes make no server call, so a "failed update" cannot be simulated by blocking a network request. | Simulated by making the browser refuse to save (storage quota error) and by writing corrupt or unsupported saved values. |
| 4 | "Readable" has no stated standard. | WCAG 2.1 AA colour contrast (4.5:1 for normal text), checked with axe-core. Element colours are also checked against the theme variables they should use. |

## 2. Scenario coverage

All scenarios are in `tests/theme.spec.ts`. TH-02 to TH-04 run for **two** themes (Amber/dark and Ocean Teal/light) to repeat the checks with another theme.

| ID | Test | Checks |
| --- | --- | --- |
| Task 1 | record the initial appearance | Default theme; screenshot and colours attached to the report |
| TH-01 | change theme from Dashboard | Preset applied (`--primary`), then mode applied (`data-theme-mode`, `--bg-card`, toggle label), and both saved |
| TH-02 | Report module reflects the theme ×2 | Report module shows exactly the theme values captured on the Dashboard |
| TH-03 | stays the same after refresh ×2 | Same theme values before and after a reload |
| TH-04 | Dashboard → Report → Dashboard ×2 | Same theme values at every step |
| TH-05 | latest choice reflected | First theme, then a second one; the Report module shows the second |
| TH-06 | direct URL and new tab | Full page load by URL, and a new tab, both show the saved theme |
| TH-07 | readable and usable, light and dark | Search tip contrast; toolbar visible and enabled; page, text, table header and cells use theme colours; dialog, label and input use theme colours; WCAG AA contrast on the page and in dialogs |
| TH-08a | corrupt saved value | Falls back to the default theme |
| TH-08b | unsupported preset id | Falls back to the default colours |
| TH-08c | unsupported mode value | The Report module should still render and fall back to a supported mode |
| TH-08d | saving refused by the browser | The page and the toggle stay consistent; a reload returns to the last saved theme |

## 3. Results and defects

The latest runs (headless Chromium, identical across repeated runs): **17 passed, 3 failed**. All 3 failures are application defects.

| # | Defect | Test | Evidence |
| --- | --- | --- | --- |
| D1 | The "💡 Search tip / Type to search across all columns instantly" tooltip text is too low-contrast: white on the preset colour. **2.53:1 in light mode, 1.56:1 in dark mode**; WCAG AA requires 4.5:1. | TH-07 (light), TH-07 (dark) | axe-core contrast result; failure screenshot, trace and video |
| D2 | A saved theme with an unsupported mode (`"mode": "purple"`) crashes the app on load: uncaught `TypeError: Cannot read properties of undefined (reading 'disabled')`. The Report module never renders and there is no theme toggle, so the user cannot recover without clearing browser storage. An unsupported **preset** is handled correctly. | TH-08c | Error message in the failure; screenshot and trace |
| D3 (minor) | When the browser refuses to save the theme, the app throws an uncaught `QuotaExceededError`. The UI stays consistent, so the test passes, but the error is not handled. | TH-08d (passes) | Recorded as a "finding" annotation in the report |

## 4. Out of scope

- Theme Studio's detailed settings (custom colours, typography, cards, tables, My Themes, Reset to defaults).
- Browsers other than Chromium; Firefox and WebKit projects are commented out in `playwright.config.ts`.
- Pixel-level visual comparison. Colours are checked through computed styles instead, which is less brittle across data changes.

## 5. Running

```bash
cp .env.example .env        # fill in BASE_URL, CUSTOMER_EMAIL, CUSTOMER_PASSWORD
pnpm install
pnpm exec playwright install chromium
pnpm exec playwright test tests/theme.spec.ts
pnpm exec playwright show-report   # screenshots, traces and videos of failures
```
