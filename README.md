# AMT Super App

AMT Super App is an Expo and React Native application for account access,
member profiles, events, notifications, leave requests, scholarship
registrations, and library services. It uses Expo Router, TypeScript,
NativeWind, and Zustand, and supports English and Khmer.

## App areas

- Sign in and account registration
- Home, service hub, event listings, and notification inbox/details
- Leave request and pre-scholarship registration flows
- Member profile, identity documents, and settings
- Library room booking flow
- Locale, appearance, notification, and camera-permission preferences

Routes are in `src/app/`. The authenticated tab layout contains Home, Services,
Notifications, and Settings; profile and service detail pages are nested routes.

## Project layout

```text
assets/              Images, icons, and bundled media
locale/              English and Khmer translation dictionaries
src/app/             Expo Router screens and layouts
src/components/      Shared UI, navigation, and feature components
src/features/        Feature-specific types and implementation
src/services/        Backend API clients
src/store/           Shared app state and persistence
src/theme/           Typography and theme helpers
backend/             Node.js and FastAPI microservices
```

The app's shared API client is in `src/services/apiClient.ts`. Backend request
and response types are kept in the service/feature type modules. Global state
is managed in `src/store/useAppStore.ts`; screen-only state stays in screens.
Translation dictionaries live in `locale/en.json` and `locale/kh.json`; keep
their keys aligned when changing localized text.

## Run the mobile app

Requirements: Node.js/npm and an Expo-compatible development environment.

```bash
npm install
```

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the backend
gateway address reachable from the device. For a physical phone, use the
development computer's LAN IP instead of `localhost`.

```dotenv
EXPO_PUBLIC_API_URL=http://<your-computer-ip>:4000
```

Start Expo:

```bash
npm run start
```

Available package scripts:

```bash
npm run android
npm run ios
npm run web
npm run lint
```

To run TypeScript's compiler check, use `npx tsc --noEmit`.

The API client uses `EXPO_PUBLIC_API_URL` when set. Otherwise it derives the
host from Expo's development server and uses port `4000`, falling back to
`127.0.0.1:4000`.

## Backend

The local backend stack, shared environment variables, service ports, and test
commands are documented in [backend/README.md](backend/README.md). Start the
backend before using authenticated app features.
