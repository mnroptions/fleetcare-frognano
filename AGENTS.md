# AGENTS.md
Rules for every coding agent (and person) working on FleetCare.

## Read first
| File | For |
|---|---|
| `SPEC.md` | What to build. It decides when documents disagree. |
| `docs/STACK.md` | Working syntax for the installed library versions. Trust it over memory. |
| `docs/DESIGN.md` | Colours, spacing, components and interface rules. Read it before any UI work. |
| `docs/ROADMAP.md` | Plans for version 2. Do not build them in version 1. |
| `CONTRIBUTING.md` | Branches, commits, pull requests. |

## Commands
| Command | Does |
|---|---|
| `bun install --frozen-lockfile` | Installs the packages (already done in the offline workspace) |
| `bun run typecheck` | TypeScript, strict |
| `bun test` | Automated tests |
| `bun run build` | Builds the client into `dist/` |
| `PORT=9000 DATABASE_PATH=/tmp/x/fleet.sqlite bun src/server/index.ts` | Starts the server with a new database |
| `bun acceptance/api-check.ts URL` | API integration checks, see `acceptance/README.md` |
| `/checks/run` | Acceptance checks, only in the build workspace |

## Structure
- `src/server/app.ts` builds the Hono app and mounts every router. `index.ts` only prepares the database and starts it.
- `src/server/routes/*.ts`: one router per resource. `src/server/auth.ts`: sessions and rights. `src/server/db/`: schema, connection, sample data.
- `src/shared/schemas.ts`: Zod schemas used by server and client.
- `src/client/`: `pages/`, `components/`, `api.ts`, `styles.css`. `tests/`: bun tests.

## Code rules
- Validate every input with Zod on the server. Never build SQL from strings that contain input; use Drizzle or `?` parameters.
- Errors are always `{"error":"message"}` with the status from SPEC.md. Never send password hashes or stack traces.
- Define each route path in one place. A router mounted with `app.route('/api', router)` uses paths without `/api`.
- Files stay under 250 lines. No `any` where a type is known, no dead code, no backup files (`*.bak`), no TODO comments.
- No new packages. No secrets, databases, `dist` or `node_modules` in Git.

## Before you finish
1. `bun run typecheck`, `bun test` and `bun run build` pass for the parts that exist.
2. `CHANGELOG.md` has a line for this change under "Unreleased". `README.md` is still correct.
3. `git status` is clean, and the branch is pushed.

## Never
Never delete `.git`, rewrite history, commit to `main`, or change the files that define the task (`SPEC.md`, `AGENTS.md`, `docs/`, `acceptance/`, package and TypeScript settings) to make a check pass.
