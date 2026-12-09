// utils/test-data.ts
import { faker } from '@faker-js/faker';

export type NewUserData = {
  fullName: string;
  username: string;
  email: string;
  phoneNumber: string;
  continent: string;
  country: string;
  state: string;
  department?: string;
  role?: string;
  status?: string;
  title?: string;
  territory?: string;
};

/** Values the Create User dropdowns show by default. */
export const DEFAULT_DROPDOWN_VALUES = {
  department: 'Engineering',
  role: 'Software Engineer',
  status: 'Full Time',
  title: 'Individual Contributor',
  territory: 'Territory West',
} as const;

// ---------- Login ----------

/** Valid credentials from .env (never hard-coded). */
export function validCredentials(): { email: string; password: string } {
  const email = process.env.CUSTOMER_EMAIL;
  const password = process.env.CUSTOMER_PASSWORD;
  if (!email || !password) {
    throw new Error('CUSTOMER_EMAIL and CUSTOMER_PASSWORD must be set in .env');
  }
  return { email, password };
}

export const LOGIN_MESSAGES = {
  /** Shown for any rejected email/password combination. */
  incorrectCredentials: 'Incorrect email or password.',
  /** Browser's own message for an email without "@" (Chromium wording). */
  missingAt: /include an '@' in the email address/i,
};

export const INVALID_LOGIN_VALUES = {
  emailWithoutAt: 'not-an-email',
  unknownEmail: 'nobody@example.com',
  anyPassword: 'whatever1',
};

// ---------- Theme ----------

/** localStorage key where the app saves the theme (preset + mode). */
export const THEME_STORAGE_KEY = 'omnieye-theme-studio';

export type ThemeMode = 'light' | 'dark';

export type ThemePreset = {
  /** Name shown in Theme Studio. */
  name: string;
  /** presetId the app saves. */
  id: string;
  /** --primary colour the preset applies in light mode. */
  primary: string;
};

/** Presets in Theme Studio > Theme Settings > Presets. */
export const THEME_PRESETS = {
  corporateBlue: { name: 'Corporate Blue', id: 'corporate', primary: '#4F6BFF' },
  emerald: { name: 'Emerald', id: 'emerald', primary: '#10B981' },
  indigoViolet: { name: 'Indigo Violet', id: 'indigo', primary: '#A97BFF' },
  graphite: { name: 'Graphite', id: 'slate', primary: '#455a64' },
  oceanTeal: { name: 'Ocean Teal', id: 'teal', primary: '#00838f' },
  amber: { name: 'Amber', id: 'amber', primary: '#e65100' },
} as const satisfies Record<string, ThemePreset>;

/** What a fresh session shows before any theme is chosen. */
export const DEFAULT_THEME = { preset: THEME_PRESETS.emerald, mode: 'light' as ThemeMode };

/** Card background colour for each mode (--bg-card). */
export const CARD_BACKGROUND: Record<ThemeMode, string> = {
  light: '#ffffff',
  dark: '#212121',
};

export type ThemeChoice = { preset: ThemePreset; mode: ThemeMode };

/** Two different themes; navigation and refresh checks run once for each. */
export const THEMES_TO_CHECK: ThemeChoice[] = [
  { preset: THEME_PRESETS.amber, mode: 'dark' },
  { preset: THEME_PRESETS.oceanTeal, mode: 'light' },
];

/** Saved values the app does not support (negative cases for TH-08). */
export const UNSUPPORTED_SAVED_THEMES = {
  corruptJson: '{not valid json',
  unknownPreset: JSON.stringify({
    state: { settings: { presetId: 'does-not-exist', mode: 'light' } },
    version: 0,
  }),
  unknownMode: JSON.stringify({
    state: { settings: { presetId: 'emerald', mode: 'purple' } },
    version: 0,
  }),
};

// ---------- User ----------

/** Random data for a new user. Pass overrides to fix any field. */
export function generateUserData(overrides: Partial<NewUserData> = {}): NewUserData {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();

  return {
    fullName: `${firstName} ${lastName}`,
    username: faker.internet.username({ firstName, lastName }).toLowerCase(),
    email: faker.internet.email({ firstName, lastName }).toLowerCase(),
    phoneNumber: faker.string.numeric(10),
    continent: faker.location.continent(),
    country: faker.location.country(),
    state: faker.location.state(),
    ...overrides,
  };
}
