# NASA-Martian

NASA-Martian is an Expo and React Native mobile application. The project uses
Expo Router for file-based navigation, TypeScript for type safety, NativeWind
for styling, and Zustand for global application state.

## Project structure

```text
.
├── assets/
│   └── images/                  # App icons, splash images, and other static assets
├── locale/
│   ├── en.json                 # English translation strings
│   └── kh.json                 # Khmer translation strings
├── src/
│   ├── app/                    # Expo Router screens and route layouts
│   │   ├── (auth)/             # Authentication routes
│   │   ├── _layout.tsx         # Root navigation and font setup
│   │   ├── index.tsx           # Initial splash screen
│   │   └── ...                 # Other application screens
│   ├── components/             # Reusable UI components
│   ├── dto/                    # Data Transfer Objects for API boundaries
│   ├── services/               # API clients and external-service integrations
│   ├── store/                  # Zustand stores for shared application state
│   │   └── useAppStore.ts
│   ├── global.css              # Global NativeWind and theme styles
│   └── i18n.ts                 # Translation lookup and locale typing
├── app.json                    # Expo application configuration
├── package.json                # Scripts and dependencies
└── tsconfig.json               # TypeScript configuration and path aliases
```

### Folder responsibilities

- **`src/app/`**: Contains screens. Each file becomes a route through Expo
  Router. Keep route-specific UI and route configuration here.
- **`src/components/`**: Contains reusable presentation components that can be
  shared by multiple screens.
- **`src/services/`**: Contains API calls and integration logic. Services
  should return typed data and should not contain screen-specific UI logic.
- **`src/dto/`**: Contains the shapes of data exchanged with the backend.
- **`src/store/`**: Contains global state and actions shared across screens.
- **`locale/`**: Contains translation dictionaries. Keep the same translation
  keys in every supported language file.
- **`assets/`**: Contains static files bundled with the application.

## DTO (Data Transfer Object)

A DTO is a typed object that defines the data transferred between the mobile
application and the backend. DTOs create a clear boundary between API data and
screen components.

Use DTOs to:

- document request and response shapes;
- provide TypeScript autocomplete and compile-time checks;
- prevent API-specific field names from spreading through the UI;
- make changes to backend contracts easier to identify and update.

Example:

```ts
// src/dto/member.dto.ts
export type MemberResponseDto = {
  id: string;
  fullName: string;
  email: string;
};

export type UpdateMemberRequestDto = {
  fullName: string;
  email: string;
};
```

Use DTOs in services rather than defining API response types inside screens:

```ts
import type { MemberResponseDto } from '@/dto/member.dto';

export async function getMember(): Promise<MemberResponseDto> {
  // Request implementation belongs in the service layer.
  return apiClient.get<MemberResponseDto>('/member');
}
```

DTOs should describe transferred data only. Keep UI state, formatting helpers,
and component behavior outside the DTO files.

## Locale and language switching

Translation dictionaries live in the root `locale/` folder:

- `locale/en.json` contains English text.
- `locale/kh.json` contains Khmer text.

`src/i18n.ts` imports the dictionaries and exposes `getTranslations(locale)`.
The `Locale` type is defined as `'en' | 'kh'`, so adding a language requires
updating the type, registering the dictionary, and adding a matching JSON file.

Example usage in a screen:

```tsx
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

const locale = useAppStore((state) => state.locale);
const copy = getTranslations(locale);

return <Text>{copy.exampleTitle}</Text>;
```

When adding a translation:

1. Add the same key to every locale JSON file.
2. Keep the meaning consistent across languages.
3. Use `getTranslations(locale)` instead of hard-coding user-facing text in
   screens.

## Store and global context

`src/store/useAppStore.ts` contains the Zustand store for state shared across
the application. It currently manages:

- the authentication token;
- the active locale;
- backend health status and status messages;
- actions for updating the token and locale;
- the backend health-check action.

Read only the state or action needed by a component:

```tsx
const locale = useAppStore((state) => state.locale);
const toggleLocale = useAppStore((state) => state.toggleLocale);
```

Use the store for state that must be shared between screens or survives
navigation. Keep temporary, screen-only values in the component with
`useState`. Avoid putting derived values or large API payloads in the global
store unless multiple parts of the app need them.

## Development

Install dependencies and start the Expo development server:

```bash
npm install
npm run start
```

Useful commands:

```bash
npm run android
npm run ios
npm run web
npm run lint
```

The `@/*` TypeScript alias points to `src/*`, so imports should prefer paths
such as `@/store/useAppStore` and `@/i18n`.
