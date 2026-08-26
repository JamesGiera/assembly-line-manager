# Assembly Lines

A small system for managing assembly lines: products, the lines built for them, the
workstations available in the plant, and the **ordered** allocation of workstations to
each line.

---

## Overview

A shop floor runs several assembly lines. Every line produces exactly one product and
consists of a sequence of workstations — the order matters, because it *is* the sequence
of operations. The same workstation (say, "Final inspection") is shared by several lines,
so the relation is many-to-many with an explicit ordering attached to each pairing.

The application lets a user:

- manage **products** (create / edit / delete),
- manage **assembly lines** (create / edit / delete, filter by product and by active status),
- manage **workstations** (create / edit / delete),
- **allocate** existing workstations to a line, remove them, and reorder them by drag & drop.

Everything behind `/auth/login` is protected by JWT.

---

## Architecture

```
transmar-assembly-lines/
├── backend/            NestJS REST API
│   ├── prisma/         schema, migrations, seed
│   ├── src/
│   │   ├── auth/           login, JWT strategy, global guard
│   │   ├── products/       Product CRUD
│   │   ├── assembly-lines/ AssemblyLine CRUD + allocations (the ordering logic)
│   │   ├── workstations/   Workstation CRUD
│   │   ├── prisma/         PrismaService (driver adapter, connection lifecycle)
│   │   ├── common/         shared DTOs, decorators, transforms, exception filter
│   │   └── config/         environment contract, validated at boot
│   └── test/           integration tests against a real PostgreSQL
├── frontend/           Angular application
│   └── src/app/
│       ├── core/           models, HTTP services, interceptors, route guards
│       ├── shared/         confirm dialog, empty state, error state
│       └── features/       login, shell, products, assembly-lines, workstations, allocations
└── docker-compose.yml  PostgreSQL for local development
```

**Backend.** One Nest module per domain. Controllers only validate and delegate; the
services own the business rules and the transactions; Prisma is reached through a single
`PrismaService`. Every endpoint is protected by a globally registered `JwtAuthGuard`, and
only `POST /auth/login` opts out via `@Public()`.

**Frontend.** Standalone Angular components with `OnPush` change detection and signals for
local state. Every route below the shell is behind `authGuard`; one HTTP interceptor
attaches the bearer token and a second turns any failure into a single readable sentence.
Feature routes are lazily loaded.

**Database.** PostgreSQL, schema owned by Prisma migrations.

---

## Tech stack

| Layer      | Technology                                                                 |
| ---------- | -------------------------------------------------------------------------- |
| Backend    | Node.js 20+, TypeScript (strict), NestJS 11, Prisma 7, PostgreSQL 16        |
| Auth       | JWT (`@nestjs/jwt` + Passport), Argon2id password hashing (`@node-rs/argon2`) |
| Validation | class-validator / class-transformer, global whitelist + `forbidNonWhitelisted` |
| Docs       | Swagger / OpenAPI at `/api/docs`                                            |
| Tests      | Jest, Supertest (integration tests against a real database)                 |
| Frontend   | Angular 22 (standalone, signals), Angular Material, Angular CDK Drag & Drop |
| Tooling    | ESLint, Prettier, Docker Compose                                            |

---

## Requirements

- **Node.js 20 or newer** (developed on 24) and npm 10+
- **Docker** (for PostgreSQL) — or any PostgreSQL 14+ instance you point `DATABASE_URL` at

> **npm 11 note.** npm 11 blocks package install scripts by default. The backend's
> `package.json` already lists the ones this project needs under `allowScripts`
> (`prisma`, `@prisma/engines`, `esbuild`), so `npm install` works out of the box. If your
> npm still warns about pending scripts, run `npm approve-scripts --allow-scripts-pending`.

---

## Installation

```bash
# 1. Database
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
cp .env.test.example .env.test      # only needed for `npm run test:e2e`
npm install
npm run prisma:generate
npm run prisma:migrate              # creates the schema
npm run prisma:seed                 # sample data + demo user
npm run start:dev                   # http://localhost:3000

# 3. Frontend (second terminal)
cd frontend
npm install
npm start                           # http://localhost:4200
```

Open <http://localhost:4200> and sign in with the demo credentials below.

---

## Environment variables

`backend/.env` (template in `backend/.env.example`, never commit the real file):

| Variable         | Required | Default                  | Description                                        |
| ---------------- | -------- | ------------------------ | -------------------------------------------------- |
| `DATABASE_URL`   | yes      | —                        | PostgreSQL connection string used by Prisma        |
| `JWT_SECRET`     | yes      | —                        | Signing key for access tokens, min. 16 characters  |
| `JWT_EXPIRES_IN` | no       | `1d`                     | Token lifetime (zeit/ms format)                    |
| `PORT`           | no       | `3000`                   | HTTP port of the API                               |
| `CORS_ORIGIN`    | no       | `http://localhost:4200`  | Comma separated list of allowed origins            |

The contract is declared in `src/config/configuration.ts` and validated at startup: a
missing `DATABASE_URL` or a too-short `JWT_SECRET` stops the process immediately instead of
failing on the first request.

The frontend keeps its API base URL in `src/environments/environment.ts` (development:
`http://localhost:3000`); the production build swaps in `environment.production.ts`, which
expects the API behind `/api` on the same origin.

---

## Database

```bash
docker compose up -d            # PostgreSQL 16 on localhost:5432
cd backend
npm run prisma:migrate          # prisma migrate dev — create/apply migrations
npm run prisma:deploy           # prisma migrate deploy — apply only (CI/production)
npm run prisma:seed             # sample data, re-runnable
npm run db:reset                # drop, re-migrate and re-seed (destroys all data)
npm run prisma:studio           # browse the data
```

`docker-compose.yml` starts PostgreSQL 16 with user `assembly`, password `assembly`,
database `assembly_lines` — exactly what `.env.example` points at. The seed is idempotent:
it upserts the demo user, products and workstations, and rewrites each line's allocations,
so running it twice always produces the same state.

---

## Running

| What              | Command                       | URL                             |
| ----------------- | ----------------------------- | ------------------------------- |
| API (watch mode)  | `cd backend && npm run start:dev` | <http://localhost:3000>      |
| API (compiled)    | `npm run build && npm run start:prod` | <http://localhost:3000>  |
| Swagger UI        | —                             | <http://localhost:3000/api/docs> |
| Frontend (dev)    | `cd frontend && npm start`    | <http://localhost:4200>         |
| Frontend (build)  | `cd frontend && npm run build`| `frontend/dist/frontend`        |

---

## Test credentials

```text
admin@example.com
Admin123!
```

They are created by the Prisma seed and pre-filled on the login form for convenience.

---

## API

Interactive documentation: **<http://localhost:3000/api/docs>**

To call a protected endpoint from Swagger UI: run `POST /auth/login` with the demo
credentials, copy `accessToken` from the response, press **Authorize**, paste it.

| Method   | Path                                             | Purpose                                    |
| -------- | ------------------------------------------------ | ------------------------------------------ |
| `POST`   | `/auth/login`                                    | Exchange credentials for a JWT (public)    |
| `GET`    | `/auth/me`                                       | Current user                               |
| `GET`    | `/products`                                      | List products                              |
| `GET`    | `/products/:id`                                  | One product                                |
| `POST`   | `/products`                                      | Create                                     |
| `PATCH`  | `/products/:id`                                  | Update                                     |
| `DELETE` | `/products/:id`                                  | Delete (409 if it still has lines)         |
| `GET`    | `/assembly-lines`                                | List, filters `?productId=` and `?active=` |
| `GET`    | `/assembly-lines/:id`                            | One line                                   |
| `POST`   | `/assembly-lines`                                | Create                                     |
| `PATCH`  | `/assembly-lines/:id`                            | Update                                     |
| `DELETE` | `/assembly-lines/:id`                            | Delete (allocations cascade)               |
| `GET`    | `/workstations`                                  | List workstations                          |
| `GET`    | `/workstations/:id`                              | One workstation                            |
| `POST`   | `/workstations`                                  | Create                                     |
| `PATCH`  | `/workstations/:id`                              | Update                                     |
| `DELETE` | `/workstations/:id`                              | Delete (409 if still allocated)            |
| `GET`    | `/assembly-lines/:id/workstations`               | Allocations, ordered by position           |
| `POST`   | `/assembly-lines/:id/workstations`               | Allocate an existing workstation           |
| `DELETE` | `/assembly-lines/:id/workstations/:workstationId`| Remove one allocation                      |
| `PUT`    | `/assembly-lines/:id/workstations/reorder`       | Replace the ordering (transactional)       |

Filters combine: `GET /assembly-lines?productId=1&active=true`.

Errors always come back in the same shape:

```json
{ "statusCode": 409, "message": "Workstation \"Testing\" is already allocated to this assembly line at position 5", "error": "Conflict" }
```

Validation failures return `400` with `message` as a list of strings.

---

## Tests

```bash
cd backend

npm test            # unit tests (no database needed)
npm run test:e2e    # integration tests against the database in .env.test
npm run test:cov    # unit tests with coverage
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
```

`npm run test:e2e` first applies the migrations to the database in `backend/.env.test`
(default `assembly_lines_test`) and then boots the **real** application — same modules,
pipes, filters and guards as production — against it. The suites truncate the business
tables between tests, which is why they must never point at your development database.

What is covered:

- **Auth** — successful login, wrong password, unknown email (identical generic message),
  malformed payload, `/auth/me` with and without a token, and that every business endpoint
  rejects anonymous calls.
- **Products** — create, list ordering, read, update, delete, name trimming, duplicate name
  (409), unknown property rejected, non-numeric id rejected, delete blocked while lines exist.
- **Assembly lines** — create with defaults, required fields, unknown product, duplicate name
  within a product (allowed across products), filtering by product / by status / both,
  invalid filter value, unknown query parameter, update, delete with cascading allocations.
- **Workstations** — CRUD, required fields, duplicate short name, list ordering.
- **Allocations** — append with consecutive positions, duplicate rejected, unknown
  workstation rejected, same workstation on two lines, reorder (including a neighbour swap
  that exercises the unique-position constraint), reorder persisted across a fresh read,
  reorder with a foreign workstation rejected, reorder missing an allocated workstation
  rejected, duplicates and empty list rejected, failed reorder leaves the old order intact,
  removal closes the gap in the ordering, and a still-allocated workstation cannot be deleted.

```bash
cd frontend
npm run lint        # ESLint + Angular template/a11y rules
npm run build       # production build
```

---

## Design decisions

### Naming: snake_case in the database, camelCase in the code

The task's data model names the fields `short_name` and `pc_name`, so the database uses
snake_case consistently — tables *and* columns (`short_name`, `pc_name`,
`assembly_line_id`, `created_at`, ...). Prisma's `@map` keeps the generated client in
idiomatic camelCase, so the TypeScript code and the JSON API are unaffected: the wire
format stays `shortName` / `pcName`, which is what an Angular client expects.

### Why the `AssemblyLineWorkstation` table exists

A workstation is a shared physical resource: "Final inspection" appears on several lines,
and a line is a sequence of several workstations — a genuine many-to-many relation. A plain
join table would be enough to record *which* workstations belong to a line, but the line's
value is its **order**, and order is a property of the pairing, not of either side. So the
join table is a first-class entity carrying `position` (plus its own timestamps).

Its constraints:

- `@@id([assemblyLineId, workstationId])` — the composite primary key makes it impossible to
  allocate the same workstation twice to the same line.
- `@@unique([assemblyLineId, position])` — two workstations cannot occupy the same slot.
- indexes on `workstationId` (and the FKs) for the reverse lookups.

### How `position` works

`position` is 1-based and always contiguous inside a line: `1..n`, no gaps. The client never
sets it.

- **Allocation** appends: the service reads `MAX(position)` for the line and writes
  `max + 1`, inside a transaction so the read and the dependent write cannot interleave.
- **Removal** deletes the row and renumbers the survivors, so the numbering stays contiguous.
- **Reading** always orders by `position`, so the API response order *is* the line order.

### How reorder works

`PUT /assembly-lines/:id/workstations/reorder` takes the complete list of workstation ids in
the desired order. The whole operation runs in one `$transaction`:

1. the line must exist;
2. every id in the payload must already be allocated to this line — no silent additions;
3. every currently allocated workstation must appear in the payload — no silent removals, so
   a stale client cannot drop a station by sending an outdated list;
4. positions are rewritten in **two passes**.

The two passes are the interesting part. Because `(assemblyLineId, position)` is unique,
assigning the final numbers directly would collide the moment two workstations swap places —
writing "B goes to 1" while A still sits at 1 violates the constraint. The first pass parks
every row on a *negative* position (`-1, -2, …`), a range real data never uses, which frees
all the target numbers; the second pass then claims `1..n`. An alternative would be a
`DEFERRABLE INITIALLY DEFERRED` unique constraint, which Prisma cannot express declaratively;
the two-pass write keeps the schema portable and the intent visible in the code.

If any check fails the transaction rolls back and the previous order survives untouched —
there is a test for exactly that.

### How the API is secured

- Passwords are hashed with **Argon2id** (`@node-rs/argon2`, prebuilt binaries — no
  node-gyp toolchain required). Plaintext passwords are never stored or logged.
- `POST /auth/login` returns the same `401 Invalid email or password` for an unknown email
  and for a wrong password, so the endpoint cannot be used to enumerate accounts.
- `JwtAuthGuard` is registered as an `APP_GUARD`, i.e. **protected by default**: a new
  controller is secure the moment it is written, and only an explicit `@Public()` opens a
  route. `GET /auth/me` and every business endpoint require `Authorization: Bearer <token>`.
- The JWT strategy re-reads the user from the database on every request, so a token that
  belongs to a deleted account stops working immediately rather than at expiry.
- Secrets live in `.env` (git-ignored); `.env.example` documents them. The application
  refuses to boot with a missing or too-short `JWT_SECRET`.
- A global `ValidationPipe` runs with `whitelist` **and** `forbidNonWhitelisted`, so unknown
  properties are rejected with a `400` instead of being silently ignored.
- CORS is limited to the origins in `CORS_ORIGIN`.

### Token storage: localStorage, and the trade-off

The access token is kept in `localStorage` and attached by an HTTP interceptor.

- **Why:** the SPA and the API are separate origins in development, the flow is a plain
  bearer-token API, and this keeps the session across a page refresh with no extra moving
  parts — which is what "do not over-complicate the architecture" asks for.
- **The cost:** `localStorage` is readable by any JavaScript running on the page, so a
  successful XSS can steal the token. An `HttpOnly; Secure; SameSite=Strict` cookie would be
  immune to that, at the price of needing CSRF protection, a shared origin (or credentialed
  CORS), and cookie handling in every request.
- **Mitigations in place:** Angular escapes interpolated content by default and the app has
  no `innerHTML` / `bypassSecurityTrust*` anywhere; tokens are short-lived (`1d`, easily
  shortened); a `401` clears the session immediately.
- **For production** the recommendation is the HttpOnly cookie plus a CSRF token, with the
  API served from the same origin as the SPA (the production environment file already
  assumes `/api`).

### Deletion rules

Deletion is deliberately conservative — nothing that is still in use disappears silently.

| Entity           | Rule                        | Behaviour                                                                                             |
| ---------------- | --------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Product**      | `onDelete: Restrict`        | Refused with `409` while any assembly line references it. Delete or reassign the lines first.          |
| **AssemblyLine** | `onDelete: Cascade` on join | Deleting a line deletes its allocation rows — they are meaningless without the line. The workstations themselves survive. |
| **Workstation**  | `onDelete: Restrict` on join| Refused with `409` while it is allocated anywhere; the message names the lines. Remove the allocations first. |

The rules are enforced by foreign keys in the database *and* checked in the services, so the
user gets an actionable message ("…is still allocated to 2 assembly line(s) (Convey line,
Final assembly line)") rather than a raw constraint violation. A `PrismaExceptionFilter`
catches anything that still slips through a race and maps it to a proper 4xx.

### Other trade-offs worth naming

- **Allocation endpoints return the full ordered list.** Slightly more data per response, but
  the client never has to patch a local copy and guess the resulting order — it renders what
  the database actually holds.
- **Reordering in the UI is a two-step action.** Dragging rearranges the list locally and
  marks it dirty; "Save order" sends a single `PUT`. A long rearrangement costs one request
  instead of one per drop, and the user can back out with "Discard".
- **`Int` autoincrement ids,** matching the task's examples (`{"workstationId": 5}`). UUIDs
  would hide row counts and ease sharding; sequential integers keep URLs and Swagger examples
  readable, which is the better fit here.
- **Line names are unique per product, not globally** — two products may each have a
  "Convey line", which is how a real plant names things.
- **No pagination.** The data volume in this domain (products, lines, stations) is small and
  the task did not ask for it; adding it would be a `skip`/`take` on the list endpoints.
- **Single user role.** The task only calls for authentication, so there is no RBAC; adding a
  `role` column plus a `@Roles()` guard would be the natural extension.

---

## Screenshots

The application has five screens, all reachable from the sidebar after signing in:

| Screen                                 | What it shows                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `/login`                               | Sign-in card with validation and demo credentials                                  |
| `/assembly-lines`                       | Table (name, product, status, workstation count) with product/status filters and "Manage Workstations" |
| `/products`                            | Product table with line counts, create/edit dialog, delete confirmation            |
| `/workstations`                        | Workstation table with a "used on lines" counter                                   |
| `/assembly-lines/:id/workstations`     | Ordered allocation list with drag & drop handles, add panel, unsaved-order banner   |

Drop image files into `docs/screenshots/` and reference them here, e.g.
`![Allocations](docs/screenshots/allocations.png)`.
