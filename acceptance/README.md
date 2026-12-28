# Acceptance checks
Written by the project maintainers, not by the model. They test the running app from outside.

| File | Kind | Covers |
|---|---|---|
| `db-check.ts` | Database | Tables and sample data |
| `api-check.ts` | API integration | Sign-in, sessions, SQL injection, validation, vehicles, jobs, summary, CSV, roles and customers, assistant |
| `ui-check.mjs` | End to end, real browser | Sign-in, dashboard, vehicles, jobs board, roles, dark mode, phone layout, assistant; saves screenshots |
| `mock-ai.ts` | Helper | Stand-in for the AI server |

```sh
bun acceptance/mock-ai.ts &
AI_BASE_URL=http://127.0.0.1:9181/v1 AI_API_KEY=test-key AI_MODEL=test PORT=9000 DATABASE_PATH=/tmp/new/fleet.sqlite bun src/server/index.ts &
bun acceptance/api-check.ts http://127.0.0.1:9000
node acceptance/ui-check.mjs http://127.0.0.1:9000 /tmp/shots
```
Use a new, empty database: the checks create and delete data. Unit tests are in `tests/` and run with `bun test`.
