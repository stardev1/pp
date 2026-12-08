# ParcelPath

**Send and track parcels between five US cities. A fictional delivery company for the 10Alytics DevOps Bootcamp Mini Capstone.**

> **Educational use only.** ParcelPath is a fictional company. The company, people, hubs, addresses, prices and phone numbers are made up. See [Disclaimer](#disclaimer).
> Read the **Mini Capstone Project** document first. This README only describes the application.

---

## What is in this repository, and what is not

This repository is the **application only**: a website, an API, a database schema and automated tests. It works on a laptop out of the box.

Everything that runs, checks, ships and watches it is **your team's job**, and is deliberately missing:

| Provided here | Your team builds |
| --- | --- |
| React website (`frontend/`) | The AWS network, security groups and EC2 server |
| Node.js + Express API (`backend/`) | Server set-up: users, permissions, nginx, systemd, PostgreSQL, Redis |
| PostgreSQL schema and seed data (`database/`) | The GitHub Actions pipeline in `.github/workflows/` |
| Redis caching inside the API | Deploy scripts with a health check and rollback |
| 27 backend tests and 13 frontend tests | Bash monitoring script and Python report |
| ESLint and Prettier set-up | Branch protection, pull request rules and team workflow |
| This README | Your own README sections, runbook, diagrams and evidence |

---

## The application

```mermaid
flowchart LR
    browser["Customer's browser"] --> web["Frontend<br/>React website<br/>(static files)"]
    browser -- "/api/..." --> api["Backend<br/>Express API<br/>(Node.js 26)"]
    api -- "1. cache first" --> redis[("Cache<br/>Redis 7")]
    api -- "2. on a miss" --> pg[("Database<br/>PostgreSQL 16")]
```

| Part | Folder | Technology | What it does |
| --- | --- | --- | --- |
| Frontend | `frontend/` | React 19, Vite, plain CSS | Home, Track a Parcel, Send a Parcel (with a live price), Our Hubs |
| Backend | `backend/` | Node.js 26, Express 5 | JSON API: hubs, price quotes, bookings, tracking, staff status updates |
| Database | `database/` | PostgreSQL 16 | Hubs, price bands, shipments and their tracking events |
| Cache | (inside the API) | Redis 7 | Caches the hub list and price quotes. If Redis is down, the API still works |

### Pages

- **Home:** tracking box, services, how it works, the five hubs.
- **Track a Parcel** (`/track/PP-XXXXXXXX`): status, route, price, expected date and a timeline.
- **Send a Parcel** (`/send`): validated form with a live price from `/api/quote`. Booking returns a tracking code.
- **Our Hubs** (`/hubs`): addresses, opening hours and fictional phone numbers.

---

## Run it on your laptop

You need **Node.js 26**, **PostgreSQL 16** and **Redis 7**. Check with `node -v`, `psql --version` and `redis-cli ping` (it should print `PONG`).

**1. Settings**

```bash
cp .env.example .env
```

**2. Database user and databases** (Ubuntu or WSL; on macOS drop `sudo -u postgres`)

```bash
sudo -u postgres psql -c "CREATE ROLE parcelpath LOGIN PASSWORD 'parcelpath';"
sudo -u postgres createdb -O parcelpath parcelpath_dev
sudo -u postgres createdb -O parcelpath parcelpath_test
```

**3. API** (first terminal)

```bash
cd backend
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Expected output:

```text
applied 001_create_tables.sql
1 migration(s) applied
seed complete: 5 hubs, 2 price bands
cache cleared: 0 key(s)
ParcelPath API dev listening on 127.0.0.1:3000
[cache] connected
```

**4. Website** (second terminal)

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. Vite forwards every `/api` request to the API on port 3000.

**5. Check the API**

```bash
curl http://localhost:3000/api/health
```

```json
{"status":"ok","database":"ok","cache":"ok","version":"dev"}
```

---

## Tests and code quality

```bash
cd backend
npm run lint      # ESLint + Prettier
npm test          # 27 tests against real PostgreSQL and Redis

cd ../frontend
npm run lint
npm test          # 13 tests in a simulated browser
npm run build     # production website in frontend/dist
```

- Backend tests need `TEST_DATABASE_URL` (a database whose name **ends in `_test`**, or they refuse to run) and `TEST_REDIS_URL` (or `DATABASE_URL` and `REDIS_URL`).
- `npm run format` fixes formatting problems.
- Every command exits with code `0` on success and non-zero on failure, so a pipeline can use them directly.

---

## Environment variables

All configuration comes from environment variables. Nothing is hard-coded.

| Variable | Example | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Address the API listens on. On a server, keep it local and put nginx in front. |
| `PORT` | `3000` | Port the API listens on. |
| `NODE_ENV` | `production` | `development` on laptops, `production` on servers. |
| `DATABASE_URL` | `postgres://USER:PASSWORD@127.0.0.1:5432/parcelpath` | PostgreSQL connection string. **Secret.** |
| `TEST_DATABASE_URL` | `postgres://parcelpath:parcelpath@localhost:5432/parcelpath_test` | Database for tests. Must end in `_test`. |
| `REDIS_URL` | `redis://127.0.0.1:6379/0` | Redis connection. Empty switches caching off. |
| `TEST_REDIS_URL` | `redis://localhost:6379/1` | Redis for tests (separate database number). |
| `CACHE_TTL_SECONDS` | `300` | How long cached answers are kept. |
| `STAFF_API_KEY` | `openssl rand -hex 24` | Secret that hub staff send as `X-Staff-Key` to update a parcel. Empty switches updates off. **Secret.** |
| `CORS_ORIGIN` | *(empty)* | Other browser origins allowed to call the API. Empty means none. |
| `RATE_LIMIT_MAX` | `10` | Bookings allowed per IP address every 15 minutes. |
| `TRUST_PROXY` | `1` | Set to `1` behind nginx so rate limiting sees the real client IP. |
| `APP_VERSION` | `20261210-1405-3f2a9c1` | Shown by `/api/health`. Set it to your release name so a deploy can check the right version is live. |

---

## API reference

All responses are JSON. Errors always look like:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please check the quote details.", "details": [{ "field": "weightKg", "message": "Enter a weight between 0.1 kg and 50 kg." }] } }
```

| Method and path | What it does | Success | Common errors |
| --- | --- | --- | --- |
| `GET /api/health` | Checks the API and the database, and reports the cache | `200 {"status":"ok","database":"ok","cache":"ok","version":"..."}` | `503` when the database is unreachable. A down cache still returns `200` with `"cache":"unavailable"`. |
| `GET /api/hubs` | Lists the five hubs. Cached. | `200 {"hubs":[...]}` | |
| `GET /api/quote?from=CHI&to=ATL&weightKg=2.5&service=express` | Prices a parcel without booking it. Cached per combination. | `200 {"quote":{"priceCents":2475,"etaDays":2,...}}` | `400` same hub, unknown hub, bad weight or service |
| `POST /api/shipments` | Books a parcel. Rate limited. | `201 {"trackingCode":"PP-7K2M9QXA","priceCents":1650,"etaDate":"...","status":"booked"}` | `400` validation, `429` too many bookings |
| `GET /api/shipments/:code` | Tracks a parcel. Never cached. First names only, never phone numbers. | `200 {"shipment":{...,"events":[...]}}` | `400` bad format, `404` not found |
| `POST /api/shipments/:code/events` | Hub staff move a parcel forward. Needs the `X-Staff-Key` header. | `201 {"trackingCode":"...","status":"in_transit"}` | `401` wrong key, `409` going backwards, `503` updates switched off |

Responses from cached endpoints carry an `X-Cache` header: `HIT` (from Redis), `MISS` (from PostgreSQL, now saved in Redis) or `BYPASS` (caching is off).

**Booking body** for `POST /api/shipments`:

```json
{
  "senderName": "Ada Obi",
  "senderPhone": "+1 206 555 0142",
  "recipientName": "Musa Bello",
  "recipientPhone": "+1 404 555 0177",
  "from": "CHI",
  "to": "ATL",
  "weightKg": 2.5,
  "service": "standard"
}
```

**Moving a parcel forward** (what hub staff do). Statuses only move forward: `booked`, `received_at_hub`, `in_transit`, `arrived_at_hub`, `out_for_delivery`, `delivered`.

```bash
curl -X POST http://localhost:3000/api/shipments/PP-7K2M9QXA/events \
  -H "Content-Type: application/json" \
  -H "X-Staff-Key: $STAFF_API_KEY" \
  -d '{"status":"received_at_hub","hub":"CHI","note":"Dropped off at the counter"}'
```

### Pricing

`price = base fee + weight x price per kg`, rounded up to the next 25 cents. All amounts are stored and sent as whole **US cents** (`1650` means $16.50), so there are no rounding errors. Express costs 50% more and takes about half the time.

| Band | When | Base fee | Per kg | Standard days |
| --- | --- | --- | --- | --- |
| `same_region` | Both hubs in one region (Chicago and Detroit, or Atlanta and Dallas) | $8.00 | $1.25 | 2 |
| `national` | Hubs in different regions | $12.00 | $1.75 | 4 |

---

## Database

```mermaid
erDiagram
    hubs ||--o{ shipments : "origin / destination"
    shipments ||--o{ shipment_events : "has timeline"
    hubs |o--o{ shipment_events : "where it happened"
    rate_bands ||..o{ shipments : "prices"

    hubs {
        serial id PK
        text code UK "CHI, DET, ATL, DAL, SEA"
        text city
        text region
        text address
        text phone "fictional"
        text hours
    }
    rate_bands {
        text band PK "same_region, national"
        int base_fee
        int per_kg
        int standard_days
    }
    shipments {
        serial id PK
        text tracking_code UK "PP-7K2M9QXA"
        text sender_name
        text sender_phone
        text recipient_name
        text recipient_phone
        int origin_hub_id FK
        int destination_hub_id FK
        numeric weight_kg
        text service "standard, express"
        int price_cents
        date eta_date
        text status
    }
    shipment_events {
        serial id PK
        int shipment_id FK
        text status
        int hub_id FK "nullable"
        text note
        timestamptz created_at
    }
```

- `npm run db:migrate` (in `backend/`) runs any SQL file in `database/migrations/` that has not run yet, and records it in `schema_migrations`. Safe to run on every deploy.
- `npm run db:seed` loads hubs and price bands, then empties the Redis cache. Safe to run on every deploy. It never touches shipments.
- On a server you can run the same scripts with an env file: `node --env-file=/path/to/env scripts/migrate.js`.

---

## Things your deployment must respect

These are facts about the app, not instructions on how to build your pipeline:

1. **The API must not face the internet directly.** It listens on `HOST:PORT`. Put nginx (or similar) in front.
2. **The website is static files.** `npm run build` writes them to `frontend/dist/`. Any path that is not a file must fall back to `index.html` (for example `/track/PP-7K2M9QXA`).
3. **`/api/` requests go to the API.** The website calls relative URLs such as `/api/hubs`.
4. **Run migrations, then the seed, before starting a new version.**
5. **`/api/health` is your health check.** `200` with `"status":"ok"` means the API and the database work.
6. **Production installs need only runtime packages:** `npm ci --omit=dev` in `backend/`.
7. **Secrets** (`DATABASE_URL`, `STAFF_API_KEY`) belong in an env file on the server and in GitHub secrets, never in Git.

---

## Project structure

```text
parcelpath/
├── backend/
│   ├── src/
│   │   ├── app.js            Builds the Express app (helmet, CORS, rate limit, routes, errors)
│   │   ├── server.js         Starts the API
│   │   ├── config.js         Reads settings from environment variables
│   │   ├── cache.js          Redis cache-aside helper (never breaks the API)
│   │   ├── pricing.js        Price and delivery time rules
│   │   ├── validation.js     Input rules
│   │   └── routes/           health, hubs, quote, shipments
│   ├── scripts/              migrate.js, seed.js, db-tools.js
│   └── tests/                Vitest + Supertest against real PostgreSQL and Redis
├── frontend/
│   ├── src/pages/            Home, Track, Send, Hubs, NotFound
│   ├── src/components/       Layout, icons and illustrations, loading and error states
│   ├── src/styles/           Design tokens and styles
│   └── tests/                React Testing Library tests
├── database/
│   ├── migrations/           001_create_tables.sql
│   └── seed/seed.sql
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

---

## Disclaimer

ParcelPath is a **fictional company** created **for educational purposes only**, for the 10Alytics DevOps Bootcamp. It is not a real business, and it is not connected to any real company, brand or person.

- The company, its people, hubs, street addresses, prices and service are invented. Any resemblance to a real business or person is a coincidence.
- The cities are real places, used only as settings. Street addresses are made up.
- Phone numbers use the US 555-0100 to 555-0199 range, which is reserved for fiction and never connects to anyone.
- No parcel will ever be collected or delivered, and no payment is ever taken.
- Do not enter real personal information on a deployed copy. Use made-up names and the example phone numbers.

Licensed under the [MIT License](LICENSE).
