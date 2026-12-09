# Ogun LGA Certificate Portal (frontend)

React + Vite app where residents apply and pay for their LGA Certificate of Origin, staff approve applications, and anyone can verify a certificate.

## Getting started

```bash
nvm use                 # Node version from .nvmrc (Vite 7 needs Node >= 20.19)
cp .env.example .env    # then adjust values if needed
npm ci
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-checks (`tsc`) then builds to `dist/` |
| `npm run typecheck` | Type-check only |
| `npm run lint` | ESLint (JS + TS) |
| `npm run preview` | Serves the production build locally |

## Environment variables

Defined in `.env.example`, typed in `src/vite-env.d.ts`, validated at startup in `src/config/env.ts`.

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend origin, without a trailing slash or `/api/v1` |

`.env` is git-ignored. On Vercel, set the same variables under **Project → Settings → Environment Variables**: the app refuses to start without them.

Anything prefixed `VITE_` ends up in the browser bundle. It is configuration, not a secret store: never put private keys here.

## Project structure

```
src/
  app/          App shell: router (App.tsx), providers, route guards, session-expiry handling
  api/          One module per backend area: typed request functions + React Query hooks
  config/       Typed environment access
  lib/          http client (axios instance, errors), session storage, query client
  types/        Backend data types (from the Postman collection)
  components/   Screens and UI (legacy .jsx screens are being ported to .tsx)
  context/      React context (UserContext)
```

## Conventions

- **API calls** go through `src/api/*`, never `axios`/`fetch` directly in a component:
  ```tsx
  const { data: application, isLoading, error } = useApplication(id);
  const createApplication = useCreateApplication();
  await createApplication.mutateAsync(input);
  ```
  The shared client (`src/lib/http.ts`) adds the auth token, unwraps the `{ success, message, data }`
  envelope and throws a single `ApiError` type. Show messages with `getErrorMessage(error)`.
- **Cache keys** live in `src/api/queryKeys.ts`. Mutations invalidate or update the queries they affect.
- **Auth**: routes are protected in `src/app/App.tsx` with `<RequireAuth allow={[...]}>`. A 401 on an
  authenticated request signs the user out and sends them to the right login page.
- **Imports** use the `@/` alias for `src/`.
- **New code is TypeScript** (`strict`). Legacy `.jsx` files still compile (`allowJs`) and are ported screen by screen.

## Migration status

- [x] Phase 1: TypeScript, env config, shared http client, React Query, route guards
- [x] Phase 2: typed API modules + hooks for every endpoint in the Postman collection
- [ ] Phase 3: port applicant screens to TS + hooks
- [ ] Phase 4: port admin/official screens to TS + hooks
- [ ] Phase 5: cleanup (dead code, console logs, legacy lint errors)

Types marked **UNCONFIRMED** in `src/types/api.ts` and `src/api/*` have no example in the Postman
collection; confirm them against real responses while porting the screen that uses them.
