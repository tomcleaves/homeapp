# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Home App": an app shared by two people (Tom and Sophia) on Cloudflare's free tier: a lunch & dinner planner, a recipe library of everything they've planned, and a house-jobs to-do list. It replaces an earlier claude.ai artifact. Planned later (not built yet): ingredient extraction and per-meal cost estimates from Ocado order emails, which will hang off the `recipes` table. Keep everything within free-tier services.

## Commands

Package manager is **pnpm**.

```bash
pnpm dev                      # Vite + Workers runtime at http://localhost:5173 (needs .dev.vars, see below)
pnpm test                     # all tests (run inside workerd with a throwaway D1)
pnpm test test/meals.test.ts  # one file
pnpm test -t "leftovers"      # tests whose name matches
pnpm typecheck                # tsc -b across all three tsconfigs
pnpm build                    # typecheck + vite build → dist/
pnpm run deploy               # build + wrangler deploy
pnpm cf-typegen               # regenerate worker/worker-configuration.d.ts after editing wrangler.jsonc
pnpm db:generate              # drizzle-kit: schema.ts → new SQL file in migrations/
pnpm db:migrate:local         # apply migrations to local D1 (needed once before `pnpm dev`)
pnpm db:migrate:remote        # apply migrations to the deployed D1
```

There is no linter configured. Local dev requires `cp .dev.vars.example .dev.vars`.

## Deployment

The live app is at `homeapp.thomascleaves.online`. Cloudflare Workers Builds is connected to this repo, so **every push to `main` deploys to production**.
- The build command (`pnpm test && pnpm run build`) is set in the Cloudflare dashboard, not in this repo. A failing test stops the deploy.
- Migrations are **not** applied automatically. If a change adds a file to `migrations/`, say so in the PR: `pnpm db:migrate:remote` has to be run before merging, and the migration must be safe for the version that's still live.

## Architecture

**One Worker serves everything.** `wrangler.jsonc` sets `assets.run_worker_first: ["/api/*", "/mcp"]`, so only those reach the Hono app in `worker/index.ts`; every other path is the built React app from Workers static assets, with SPA fallback to `index.html`. The `@cloudflare/vite-plugin` runs both in one `vite` dev server.

**MCP server** (`worker/mcp/`, mounted at `/mcp` in `worker/index.ts`, also in `run_worker_first`): stateless Streamable HTTP via `createMcpHandler` from `@modelcontextprotocol/server` (v2), a fresh `McpServer` per request. It exposes meal, recipe and house-job tools (`homeapp_*`, one file per area in `worker/mcp/tools/`), an `homeapp_overview` tool, and four prompts (`worker/mcp/prompts.ts`).
- The server `instructions` (`instructions()` in `worker/mcp/server.ts`) are rebuilt per request with today's UK date, plus household conventions and workflow rules. Keep them in step with the tools.
- `homeapp_create_job` reuses an existing room's spelling (`existingRoom`) and flags similar open jobs (`similarOpenJobs`). `homeapp_set_meal` fills a blank slot's text with the recipe's name, so leftovers work.
- `/mcp` goes through the same `requireUser` as `/api` (plus an Origin check). In production a second, path-scoped Access app with **managed OAuth** signs agents in and forwards the normal Access JWT, which is why `ACCESS_AUD` is a comma-separated list (main app + `/mcp` app).
- Tools never touch the DB directly: `worker/mcp/api.ts` calls the `/api` routes in-process (`api.fetch`), forwarding the caller's JWT/cookie, so all validation and business rules apply. Add a route first, then a tool on top of it.
- Tool arguments use pounds (`estimate_gbp`), converted to pence at the edge (`toPence` in `worker/mcp/format.ts`). `today` for recurring jobs comes from `londonToday()` in `shared/week.ts`, since there's no browser.
- Helpers used by both the UI and the tools live in `shared/` (`search.ts`, `jobs.ts`). `src/lib/jobs.ts` re-exports the job ones.
- Report bad calls (conflicting arguments, nothing to change, unknown id) with `fail()` from `worker/mcp/format.ts`, not `text()`, or the agent takes them for success.
- When renaming a tool or its arguments, update the names written inside `worker/mcp/prompts.ts` and `instructions()` too. The tests don't check them.
- Tests in `test/mcp.test.ts` POST JSON-RPC to `/mcp` as the dev user; the 2026-07-28 revision also needs `mcp-method` and envelope `_meta` keys.

**Auth is Cloudflare Access, verified again in the Worker** (`worker/auth.ts`, `requireUser` middleware on all `/api/*`):
- In production, Access fronts the hostname and adds a JWT (`Cf-Access-Jwt-Assertion` header or `CF_Authorization` cookie). The Worker verifies signature, issuer (`https://<ACCESS_TEAM_DOMAIN>`) and audience (any AUD in the comma-separated `ACCESS_AUD`) with `jose`.
- If `ACCESS_TEAM_DOMAIN`/`ACCESS_AUD` are empty, the API returns 503 for every request (fail closed). Both are set in the committed `wrangler.jsonc`; they are public identifiers, not secrets.
- `DEV_AUTH_EMAIL` (from `.dev.vars`) bypasses Access **only when the request hostname is localhost**. Keep that hostname check.
- A token from either Access app is accepted on both `/api/*` and `/mcp`, so keep the two apps' Allow policies identical: an email allowed on one can reach both.
- `ALLOWED_EMAILS` (comma-separated secret) is an optional second allow-list. It is deliberately not set: the Access policies alone decide who gets in. Don't turn it on unasked.
- Every authenticated request upserts the email into `users`, because `meals.updated_by` is a foreign key to it.
- `resolveEmail` takes an injectable key-set function so tests can sign tokens with a local key pair.

**Data model** (`worker/db/schema.ts`, Drizzle on D1):
- `meals` has primary key `(date, slot)`; `slot` is `lunch | dinner`. A meal points to at most one library recipe via `recipe_id`.
- `recipes` is the recipe library: one row per distinct link (`url` is unique), with an optional user-chosen `title`. Recipes outlive their meals, so the library is a lasting record. Deleting one (`DELETE /api/recipes/:id`) unlinks its meals and removes meals that were only a link.
- An empty slot has no row: writing a slot with a blank title and no recipe deletes it (`writeSlot` in `worker/routes/meals.ts`).
- `PUT /api/meals/:date/:slot` merges partial updates. It attaches a recipe either by `recipeUrl` (find-or-create in the library) or by `recipeId`; send one or the other, and `null` detaches.
- Links are stored canonical via `normaliseRecipeUrl` (`shared/recipes.ts`: tracking params and `#anchor` stripped, host lower-cased), so the same recipe pasted twice is one library entry. Validation in `worker/validation.ts` applies it.
- A recipe's display name is its `title`, else the latest meal that used it, else the site's host (`recipeDisplayName`). `loadRecipes` in `worker/db/queries.ts` returns each recipe with every meal that used it, newest first.
- `jobs` is the house-jobs list:
  - `severity` is `low | med | high`, `doer` is `diy | trade | null` (null = not decided), and `room` is free text, whitespace-collapsed by the `room` validator;
  - `done_at` null means still to do. `PATCH /api/jobs/:id` with `done: true|false` ticks a job off or back on; un-ticking keeps `actual_pence`, and re-ticking keeps the original `done_at`.
  - `due_on` (`YYYY-MM-DD`) is optional on any job. `repeat_every` + `repeat_unit` (`week | month | year`) make a job recurring; they're both set or both null, enforced in zod rather than a CHECK, because adding a CHECK to an existing table makes Drizzle rebuild it.
  - **Recurring:** ticking a repeating job off creates the next copy, with the same details, `due_on = addInterval(today, …)` (`today` comes from the browser) and its parts copied as unbought. `next_job_id` links the two. A re-tick won't create a duplicate, and an un-tick deletes the next copy if it isn't done yet. The PATCH response is `{job, created?, removedId?}`.
  - `job_parts`: parts to buy per job (name, optional link, `bought_at`), deleted along with their job (`ON DELETE CASCADE`). They're edited via `/api/jobs/:id/parts` and `/api/parts/:id`, and each route returns the whole parent job. `loadJobs` in `worker/db/queries.ts` attaches parts to jobs.
- **Money is whole pence (integers) everywhere**: `estimate_pence`/`actual_pence` in the DB and API. Convert only at the UI edge with `shared/money.ts`: `parsePounds` for input, `formatPence` for display, `penceToInput` to pre-fill fields.
- Schema changes go through `pnpm db:generate`. Never hand-edit or rewrite migrations that may already be applied; tests apply them in order. Drizzle omits `ON DELETE` on `ALTER TABLE … ADD` columns and can't express data backfills, so check a newly generated file before committing it (`0001_recipes.sql` was amended for both).

**Dates are `YYYY-MM-DD` strings everywhere**, with all arithmetic in UTC in `shared/week.ts` (weeks start Monday; `GET /api/weeks/:date` normalises any date to its Monday). Use those helpers rather than `Date` math, so the UK clock changes can't shift days. Only `localToday()` uses the browser's local time.

**Frontend ↔ API contract** is the plain types in `shared/types.ts`, consumed by `src/lib/api.ts` (a `fetch` wrapper). Hono's typed RPC client (`hc<AppType>`) is deliberately not used: importing Worker types into the DOM tsconfig pulls in Workers globals. The three tsconfigs (`app`, `worker`, `node`) keep those environments separate. `@shared/*` is aliased in both Vite and the tsconfigs.

**Pages**: three, listed in `PAGES` in `src/App.tsx`, which matches the path to a page component: the week plan (`/`, week in `?week=`), the recipe library (`/recipes`) and house jobs (`/jobs`). Routing is a tiny `pushState` router in `src/lib/router.ts` (`usePathname`, `navigate`, `linkProps`); add a real router only if pages multiply. On the jobs page, filtering and sorting are client-side (`src/lib/jobs.ts`).
- `dueState` puts each open job in one place: overdue or due within 7 days → the to-do list; further off → a collapsed "Coming up" section; no due date → the to-do list.
- A Jobs / Shopping list switch shows every unbought part across open jobs, grouped by job. Jobs ticked off during a visit stay in the to-do list, struck through, until you leave the page (`justDone` in `src/pages/jobs-page.tsx`), so the "what did it cost?" prompt stays visible. Library search is client-side (`shared/search.ts`, accent-insensitive, every word must match), since the whole library is fetched at once.

**Client state** (`src/lib/queries.ts`, TanStack Query):
- Each week is cached under `["week", monday]`; the library under `["recipes"]`. Meal mutations patch the week cache from the server response and invalidate the library. Library mutations invalidate both, since weeks show recipe names.
- Jobs (with their parts) are cached under `["jobs"]`. `useUpdateJob` and `useUpdatePart` are optimistic: they patch the cache in `onMutate` and roll back on error, so ticking things off feels instant. `useUpdateJob` also adds `created` and drops `removedId` from the cache.
- Weeks poll every 20s and jobs every 30s to pick up the other person's edits (there is no realtime sync).
- `MealSlot` keeps a local draft and debounces saves (600 ms). It only adopts server values when the field isn't focused, dirty or mid-save. It flushes a pending edit on blur and on unmount, which happens when changing weeks.
- An expired Access session shows up as a redirect or non-JSON response. `api.ts` turns that into `SignedOutError`, and the UI offers a reload.

**UI**:
- shadcn/ui (new-york) in `src/components/ui`. App-level pieces shared by pages are `Segmented` (radio-group buttons), `NativeSelect`, and `Notice`/`LoadError`. Styling uses Tailwind v4, configured in CSS: `src/index.css` maps the app's palette onto shadcn tokens and adds a custom `warm` colour. There is no `tailwind.config`.
- Dark mode follows the system setting via a `.dark` class toggled in `src/main.tsx`.
- The shadcn registry may be blocked in cloud sandboxes. If `pnpm dlx shadcn add` fails, write the component from shadcn's source by hand.

## Gotchas

- Tests use `@cloudflare/vitest-plugin` (not the retired `vitest-pool-workers`). `vitest.config.ts` blanks the auth bindings so `.dev.vars` doesn't leak into tests, and `test/apply-migrations.ts` applies migrations. Use distinct dates per test, since tests in a file share one database.
- `compatibility_date` in `wrangler.jsonc` must not be newer than the date the test plugin's bundled `workerd` supports, or the test runtime fails to start.
- `cf-typegen` uses `--strict-vars=false` so vars are typed as `string`, not as their current literal values.
- pnpm only runs install scripts for `esbuild` and `workerd` (`pnpm.onlyBuiltDependencies`). Add a package there if it needs a postinstall.
- First-time deployment and Access setup steps are in README.md.
