# @ecopark-hub/web

Internal Next.js 16 dashboard for the Ecopark Hub environmental reporting platform. All UI copy is Vietnamese; source code and documentation are English.

## Commands

Run from the repository root:

```bash
pnpm turbo run dev --filter=@ecopark-hub/web
pnpm turbo run build --filter=@ecopark-hub/web
pnpm --filter @ecopark-hub/web start
pnpm --filter @ecopark-hub/web lint
pnpm --filter @ecopark-hub/web typecheck
pnpm turbo run test --filter=@ecopark-hub/web
pnpm turbo run test:e2e --filter=@ecopark-hub/web
```

> Use Turbo for `dev`, `build`, `test`, and `test:e2e` so workspace dependencies
> such as `@ecopark-hub/api-contract` are built first. Running a package script
> directly bypasses `^build` and fails after `pnpm clean` removes dependency
> `dist` output.

## Environment

Copy `.env.example` to `.env.local`. `API_INTERNAL_URL` is server-only. Local development uses port 3001 for the dashboard and 3000 for the NestJS API. With `NEXT_PUBLIC_USE_MOCK_API=true`, `src/instrumentation.ts` starts MSW handlers for auth and profile endpoints.

## Mock users

| Role     | Email                    | Password         | Home            |
| :------- | :----------------------- | :--------------- | :-------------- |
| admin    | `admin@ecopark.local`    | `Admin@12345`    | `/tong-quan`    |
| officer  | `officer@ecopark.local`  | `Officer@12345`  | `/tong-quan`    |
| viewer   | `viewer@ecopark.local`   | `Viewer@12345`   | `/tong-quan`    |
| business | `business@ecopark.local` | `Business@12345` | `/doanh-nghiep` |

Registration returns a pending account; it does not create a mock user.

## Architecture

- `src/app` contains routes, layouts, boundaries, and same-origin BFF handlers.
- `src/features` contains auth, dashboard, and profile modules with public barrels.
- `src/components` contains shadcn/ui primitives and the authenticated shell.
- `src/lib` contains API, auth, configuration, query, and formatting infrastructure.
- `src/mocks` contains MSW fixtures and handlers.

Browser code calls same-origin `/api/*` routes only. Tokens live in httpOnly cookies; `src/proxy.ts` performs coarse checks and protected layouts enforce roles.

## Security notes

`SameSite=Lax` cookies protect current flows. CSRF protection and rate limiting remain production follow-ups owned by the API.

## Testing

Vitest and React Testing Library cover unit/component behavior; Playwright covers login, role routing, logout, registration, and profile smoke flows.
