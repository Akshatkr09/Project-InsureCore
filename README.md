# InsureCore

A focused digital insurance workflow demonstration covering products, quotes, policy issuance and renewals, endorsements, claims, evidence metadata, review decisions, appeals, settlement records and audit history.

> **Educational project only.** All seeded people and records are synthetic. Payments, notifications, identity verification and document bytes are not processed. The platform is not certified for insurance, legal, financial, privacy or regulatory compliance.

## Architecture

- **Next.js App Router + TypeScript + Tailwind** — responsive role-aware workspace.
- **Express + TypeScript** — authoritative REST API, validation, JWT authentication, RBAC and business rules.
- **PostgreSQL + Prisma** — source of truth, decimal monetary columns, unique constraints, indexes, transactional state changes and audit events.
- **FastAPI** — bounded, read-only synthetic claims analytics; it does not decide underwriting or claims.
- **Docker Compose** — local PostgreSQL and Redis; Redis is reserved for future asynchronous jobs and is not required by current synchronous flows.

## Main workflows

1. Register or sign in; seeded demo accounts cover all six required roles.
2. Browse products and create a quote.
3. Issue the quote into an active policy; policyholders can view and renew their own policies.
4. Submit a claim against an active policy. The API verifies incident date, effective period, coverage limit and duplicate incident claims.
5. Add evidence metadata (file name, MIME type and size). Actual file storage is intentionally not represented as complete.
6. Claims staff assign and review claims; only permitted statuses and amounts can be decided.
7. A rejected claim may be appealed by its policyholder.
8. Finance staff settle an approved claim using an idempotency key. A unique payment-per-claim constraint prevents duplicate payouts.
9. Audit events record important changes. Staff dashboards display operational aggregates.

## Demo accounts

All accounts use `Demo@12345`:

| Role | Email |
|---|---|
| Policyholder | customer@insurecore.demo |
| Agent | agent@insurecore.demo |
| Underwriter | underwriter@insurecore.demo |
| Claims officer | claims@insurecore.demo |
| Finance officer | finance@insurecore.demo |
| Administrator | admin@insurecore.demo |

## Local setup

Requirements: Node.js 22+, npm, Python 3.11+ for analytics, Docker (for local PostgreSQL/Redis).

```bash
cp .env.example .env
# Set DATABASE_URL and replace JWT_SECRET with a unique random secret.
docker compose up -d postgres redis
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Frontend: http://localhost:3000  
API: http://localhost:4000  
Health: http://localhost:4000/health  
Readiness: http://localhost:4000/ready

Run FastAPI analytics separately:

```bash
python -m venv .venv
# Activate the environment, then:
pip install -r analytics/requirements.txt
uvicorn analytics.main:app --host 0.0.0.0 --port 8000
```

## Test and quality checks

```bash
npm run lint
npm test
npm run build
PYTHONPATH=analytics pytest -q analytics/test_main.py
```

GitHub Actions runs TypeScript checks, Vitest domain boundary tests, Next build, and FastAPI tests on pushes and pull requests.

## API overview

All application routes are under `/api/v1`. Auth routes are public except `/auth/me`. Other routes require `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Public |
| GET | `/auth/me` | Authenticated |
| GET | `/products` | Authenticated |
| GET | `/policies` | Authenticated, owner-scoped for policyholders |
| POST | `/policies/quote` | Authenticated |
| POST | `/policies/issue` | Owner, agent, underwriter, admin |
| POST | `/policies/:id/renew` | Owner, agent, underwriter, admin |
| POST | `/policies/:id/endorsements` | Owner or authorised staff |
| PATCH | `/policies/endorsements/:endorsementId` | Underwriter, admin |
| GET/POST | `/claims` | Authenticated; owner-scoped for policyholders |
| GET | `/claims/:id` | Claim owner or staff |
| POST | `/claims/:id/documents` | Claim owner or staff (metadata only) |
| PATCH | `/claims/:id/assign` | Claims officer, admin |
| PATCH | `/claims/:id/decision` | Claims officer, admin |
| POST | `/claims/:id/appeal` | Claim owner |
| POST | `/claims/:id/settle` | Finance officer, admin; requires `Idempotency-Key` |
| GET | `/admin/dashboard`, `/admin/audit` | Authorised staff |
| GET | `/admin/users` | Admin |
| GET | `/analytics/claims-summary` | Admin and authorised staff |

Success responses use `{ "data": ... }`; errors use `{ "error": { "message": ..., "requestId": ... } }`. List routes are paginated with `page` and `limit` query parameters.

## Deployment

- A Render Blueprint (`render.yaml`) is included for the Express API. Set its `DATABASE_URL` to the managed PostgreSQL connection string and configure `JWT_SECRET` (Render generates one in the blueprint).
- Deploy the Next.js application as a Vercel project connected to this repository. Set `NEXT_PUBLIC_API_URL` to the deployed API base plus `/api/v1`.
- Set `WEB_ORIGIN` on the API to the actual Vercel deployment origin. Keep PostgreSQL credentials and JWT secrets server-side only.
- Apply database migrations before seeding. Health/readiness paths are `/health` and `/ready`.

## Design decisions and known limitations

- Amounts persist as PostgreSQL `DECIMAL`; API request fields are numeric for this educational scope. Do not use JavaScript floating-point for real-money accounting in production.
- Claim decisions and settlement are server-side. Database uniqueness, transactions and version checks provide duplicate and concurrency protection.
- JWTs are short-lived bearer tokens stored in browser local storage for the demonstration. A production deployment should prefer secure, HttpOnly, SameSite cookies with refresh/revocation and CSRF protection.
- The demo document endpoint stores metadata only. It does not upload or serve file bytes. Do not send real ID, medical or financial documents.
- Payment, email/SMS, identity checks, Redis queue workers, webhook signing, object storage, encrypted backups, monitoring metrics and restore drills are not live integrations. They are not presented as completed.
- `ADMIN` role is assigned only through controlled seed data in this demo; public registration always creates a `POLICYHOLDER`.
