# FleetCare
A maintenance manager for a vehicle fleet: vehicles, repair jobs, costs and a dashboard.

**App:** https://fleetcare.a100.taabi.org (goes online when the build passes its checks)

> **Status: in development. The app does not work yet.** Only the database step passes its checks. The server and the sign-in are being repaired.

FleetCare is an experiment: the app code is written by **FrogNano-4B** (Microsoft), running locally on vLLM, with the **Freehand** harness. The requirements, rules, design guide and checks come from the project maintainers.

## Stack
TypeScript, Bun, SQLite, Drizzle, Hono, Zod, React, React Router, TanStack Query, Recharts, Tailwind CSS.

## Run it
```sh
bun install --frozen-lockfile
bun run build
bun run start          # http://localhost:8080
```
Settings are in `.env.example`. Sample data is created in an empty database.

| Demo account | Password | Rights |
|---|---|---|
| `demoadmin` | `demoadmin` | Admin |
| `demouser` | `demouser` | Member |

## Check it
```sh
bun run typecheck
bun test
```

## Documents
[Requirements](SPEC.md) · [Design guide](docs/DESIGN.md) · [Library syntax](docs/STACK.md) · [Agent rules](AGENTS.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)
