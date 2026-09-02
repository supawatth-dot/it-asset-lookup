# HAT Asset Lifecycle Hub

An IT asset management system for tracking equipment from goods receipt to disposal:
who holds it, since when, what condition it is in, and what it is worth.

It connects the three teams that touch an asset:

| Team | What the system gives them |
|---|---|
| **HR** | Onboarding, department transfer and offboarding — each one wired to the equipment the employee actually holds |
| **IT** | Goods receipt, handover, return, repair, transfer of holder, condition checks |
| **Finance** | Asset value, purchase date, cost centre, repair spend, disposal, and which leavers have not cleared their equipment |

Covers laptops, monitors, docking stations, mice, keyboards, mobile phones, SIMs,
headsets and accessories.

---

## Table of contents

1. [Requirements](#requirements)
2. [Quick start](#quick-start)
3. [Setting up Supabase](#setting-up-supabase)
4. [Environment variables](#environment-variables)
5. [Signing in](#signing-in)
6. [Importing an asset export](#importing-an-asset-export)
7. [How the system works](#how-the-system-works)
8. [Roles and permissions](#roles-and-permissions)
9. [Project layout](#project-layout)
10. [Scripts](#scripts)
11. [Notes and known limitations](#notes-and-known-limitations)

---

## Requirements

- Node.js 20 or newer (developed against Node 22)
- A PostgreSQL 14+ database — a Supabase project, or any local Postgres for development

## Quick start

```bash
git clone <this repository>
cd it-asset-lookup

npm install                 # also runs `prisma generate`
cp .env.example .env        # then edit DATABASE_URL and SESSION_SECRET

npm run db:migrate          # create the schema
npm run db:seed             # optional: demo employees, assets, history

npm run dev                 # http://localhost:3000
```

Open <http://localhost:3000>. In the default demo auth mode you are offered one
account per role — pick one to see the interface from that role's point of view.

### Running against a local Postgres instead of Supabase

Any Postgres works. Point both URLs at it:

```env
DATABASE_URL="postgresql://postgres@127.0.0.1:5432/hat_asset_hub?schema=public"
DIRECT_URL="postgresql://postgres@127.0.0.1:5432/hat_asset_hub?schema=public"
```

## Setting up Supabase

1. Create a project at <https://supabase.com/dashboard>.
2. **Project Settings → Database → Connection string** gives you two URLs:
   - the **pooled** connection (Supavisor, port `6543`) → `DATABASE_URL`
   - the **direct** connection (port `5432`) → `DIRECT_URL`, used by migrations

   ```env
   DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
   DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
   ```

3. Apply the schema, either with Prisma:

   ```bash
   npm run db:migrate
   ```

   or by pasting `supabase/migrations/*.sql` into the Supabase SQL editor. Those
   files are generated from the Prisma migrations (`npm run db:sql`), so the two
   routes produce the same schema.

4. Close the tables to the public API keys:

   ```bash
   psql "$DIRECT_URL" -f supabase/rls.sql
   ```

   The application reads and writes through Prisma as the database owner and
   enforces authorisation in the server layer. `supabase/rls.sql` turns on row
   level security with no policies, so the `anon` and `authenticated` keys can
   reach nothing through PostgREST.

5. Seed demo data if you want something to look at:

   ```bash
   npm run db:seed
   ```

### Switching on Supabase Auth

Demo mode exists so the system can be explored without an identity provider. For
a real deployment:

```env
APP_AUTH_MODE="supabase"
NEXT_PUBLIC_SUPABASE_URL="https://<ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<anon-key>"
```

Then, for each person who needs access:

1. Create the user in **Supabase → Authentication → Users**.
2. Create a matching row in `app_users` with the same email address, the right
   `role`, and `employee_id` pointing at their employee record.

Sign-in verifies the password against Supabase Auth, then looks the person up in
`app_users` by email. Somebody who exists in Supabase Auth but not in `app_users`
is refused — application access is granted deliberately, not by having an account.

## Environment variables

Every variable is documented in [`.env.example`](.env.example). The ones that matter:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Connection used by the running app (pooled on Supabase) |
| `DIRECT_URL` | yes | Connection used by `prisma migrate` (direct, unpooled) |
| `SESSION_SECRET` | yes | Signs the session cookie. `openssl rand -hex 32` |
| `APP_AUTH_MODE` | yes | `demo` or `supabase` |
| `NEXT_PUBLIC_SUPABASE_URL` | when `supabase` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | when `supabase` | Supabase anon key |
| `NEXT_PUBLIC_APP_URL` | no | Base URL encoded into asset QR codes |
| `DEFAULT_CURRENCY` | no | Currency used when an import row has none. Defaults to `THB` |
| `MAX_IMPORT_FILE_MB` | no | Upload size limit for imports. Defaults to `10` |

## Signing in

`npm run db:seed` creates one account per role:

| Email | Role | Lands on |
|---|---|---|
| `it.admin@hat.example` | IT Admin | `/dashboard` |
| `hr@hat.example` | HR | `/hr-workflow` |
| `finance@hat.example` | Finance | `/reports` |
| `manager@hat.example` | Manager | `/dashboard` |
| `employee@hat.example` | Employee | `/me` |

In demo mode there is no password — you pick an account from the sign-in page.
**Do not deploy demo mode to anything reachable from outside your network.**

## Importing an asset export

Go to **TOPdesk Import** (`/imports/topdesk`), as IT Admin.

1. **Upload** an `.xlsx`, `.xls` or `.csv` file. The screen reports back what it
   found: the file name, every sheet, the row count, and the exact column headers
   on the sheet you pick. Nothing has been read into the system at this point.

2. **Map the columns.** Every system field starts as **Not mapped**. The system
   makes no assumption about what a column means — a column is read only once you
   have pointed a field at it. *Auto-match identical column names* is offered as a
   shortcut, and it only matches headers that are literally the same as the field
   name; anything else stays Not mapped.

   Two fields must be mapped before you can continue: **Asset Tag** and **Category**.

3. **Check the data.** This is a dry run. It reports how many rows would be
   created, updated and rejected, and lists every problem with the row number:

   - Asset Tag empty
   - Asset Tag repeated inside the file
   - Serial Number repeated inside the file
   - Serial Number already registered against a different asset tag
   - Category empty
   - dates and prices that cannot be read
   - status or condition values outside the accepted set (a warning — the default is used)

   Rejected rows are never written. They are stored on the import batch so they can
   be corrected and re-uploaded.

4. **Import.** Accepted rows are written and an `imported` audit event is recorded.

### Importing the same file twice is safe

Rows are matched on **Asset Tag**, with **Serial Number** as a cross-check.
Re-uploading the same export updates the matching assets in place instead of
creating duplicates, and rows whose values have not changed are left completely
alone — no pointless audit entries. An asset that IT has already handed out keeps
its live assignment: an import refreshes catalogue and finance attributes but will
not silently reassign a device that is in somebody's hands.

### A file to try it with

`samples/sample-asset-export.xlsx` (and the same data as `.csv`) is a **synthetic**
export written for this repository. It is not a TOPdesk export and does not claim
to reproduce TOPdesk's schema — its column names are deliberately different from
the system's field names so that the mapping step is genuinely exercised. Four of
its ten rows contain deliberate faults so the validation screen has something to
show. Regenerate it with `npm run sample:build`.

## How the system works

### Handover

`/handover` walks through employee → assets → accessories and condition → review.
Confirming writes, **in a single database transaction**:

- an `asset_assignments` row (open, `returned_at` null)
- the asset moved to `assigned`, carrying the holder's department and cost centre
- an `asset_events` entry recording the change

An asset that is already `assigned` cannot be handed to a second person, and an
asset with an open assignment cannot be handed over again until the return is
recorded. A printable handover form with per-asset QR codes and signature blocks
is produced immediately afterwards.

### Return

`/return` finds the asset by tag, serial or holder — or you scan the QR sticker,
which opens the asset page where **Record return** is one click away. The return
closes the open assignment (it is never overwritten; `returned_at` is set) and then:

- **new / good / fair** → the asset goes back to `available`
- **damaged** → the asset goes to `repair` and a repair record is opened in the same transaction
- **could not be produced** → the asset goes to `lost`

If the asset is on an offboarding checklist, the matching line is closed and the
case's return status is recomputed.

### HR lifecycle

`/hr-workflow` has three tabs:

- **Onboarding** — HR raises a request and picks a standard kit for the role. The
  kit becomes IT's preparation list; IT can change it before handover.
- **Transfer** — moving an employee re-tags every asset they hold with the new
  department and cost centre and writes an audit event per asset, so Finance can
  reconcile the change.
- **Offboarding** — HR enters the last working date and the return checklist is
  built from what the employee *actually holds*, not from a template. Each case
  reports **Pending IT Return**, **Partially Returned**, **Returned Complete** or
  **Exception / Lost / Damaged**, and Finance can see on `/reports` which leavers
  have not cleared their equipment before the exit is signed off.

### Asset kits

`/settings/asset-kits` defines the standard set per role, for example:

- **Office Employee** — laptop, 2 monitors, mouse, keyboard
- **Manager** — laptop, 2 monitors, dock, mobile
- **Workshop Supervisor** — laptop, mobile, headset

### Data integrity

- `asset_tag` is unique at the database level
- an `assigned` asset cannot be handed to a second person
- a return always closes the open assignment first
- every status change writes an `asset_events` entry
- handover, return, transfer and import each run inside a database transaction
- `asset_assignments` and `asset_events` are history: rows are closed or appended, never rewritten
- assets are never deleted — write-off sets the status to `disposed` and the record stays

## Roles and permissions

| | IT Admin | HR | Finance | Manager | Employee |
|---|---|---|---|---|---|
| Asset register | full | read | read | own team | own assets |
| Financial fields | ✓ | — | ✓ | — | — |
| Handover / return / repair | ✓ | — | — | — | — |
| Employees | full | read + write | read | own team | — |
| HR requests | ✓ | ✓ | — | — | — |
| Import | ✓ | — | — | — | — |
| Reports | ✓ | ✓ | ✓ | ✓ | — |
| Confirm receipt | — | — | — | — | ✓ |

Authorisation is enforced server-side on every page and every server action.
Reads are additionally narrowed by row-level scope, so an employee who deep-links
into `/assets` sees only their own equipment, and a manager only their team's.

## Project layout

```
prisma/
  schema.prisma            Data model
  migrations/              Generated SQL migrations
  seed.ts                  Demo dataset (safe to re-run)
supabase/
  migrations/*.sql         Same DDL, for the Supabase SQL editor
  rls.sql                  Locks every table against the anon/authenticated keys
samples/                   Synthetic export used to try the import screen
scripts/                   Sample-file and SQL-sync generators
src/
  app/(app)/               Authenticated pages
  app/api/                 Export, import and sign-out endpoints
  components/ui/           Interface primitives
  components/charts/       Dashboard charts
  lib/auth/                Session handling and the permission matrix
  lib/import/              File parsing, target fields, validation
  lib/services/            Domain logic — the transactional writes live here
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:migrate` | Apply migrations (`prisma migrate deploy`) |
| `npm run db:push` | Push the schema without a migration (prototyping) |
| `npm run db:seed` | Load or refresh the demo dataset |
| `npm run db:studio` | Prisma Studio |
| `npm run db:sql` | Regenerate `supabase/migrations/*.sql` from the Prisma migrations |
| `npm run sample:build` | Regenerate the sample export files |

## Notes and known limitations

- **Interface language.** English is the primary language. `src/lib/i18n.ts` and
  the label maps in `src/lib/constants.ts` already carry a Thai string for every
  label, so a language switch can be added without touching the components. The
  switch itself is not built yet.
- **QR codes** encode the asset's URL, built from `NEXT_PUBLIC_APP_URL`. Set that
  to the deployed origin or printed stickers will point at `localhost`.
  Scanning is done with the phone's own camera; there is no in-app scanner.
- **`xlsx` (SheetJS) 0.18.5** is the version published to npm and carries two
  advisories — a prototype-pollution issue and a ReDoS. Both are mitigated here:
  the parser never uses SheetJS' keyed-object output (rows are assembled onto
  null-prototype objects in `src/lib/import/parse.ts`), and uploads are size-capped
  and restricted to the IT Admin role. To remove the advisories entirely, install
  the maintained build from the vendor's own registry:

  ```bash
  npm install https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
  ```

- **Depreciation** is not calculated. Purchase date, price, currency and cost
  centre are all recorded, so a depreciation view is a reporting addition rather
  than a data-model change.
- The offboarding **Finance clearance** is presented as a status Finance can read;
  it does not block a payroll or HR system, since there is no integration with one.
