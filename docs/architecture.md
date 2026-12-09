# Architecture notes

```mermaid
flowchart LR
  Browser[Next.js policyholder and staff portal] -->|HTTPS REST + JWT| API[Express API]
  API --> DB[(PostgreSQL / Prisma)]
  API -->|read-only synthetic claim payload| Analytics[FastAPI analytics]
  API -. reserved for background work .-> Redis[(Redis)]
```

## Data ownership

Express owns all authoritative business entities: users, products, policies, endorsements, claims, claim document metadata, payments, idempotency keys and audit events. FastAPI accepts a bounded analytics payload and computes descriptive aggregates; it does not persist or mutate policy/claim decisions.

## Claim lifecycle

```mermaid
stateDiagram-v2
  [*] --> SUBMITTED
  SUBMITTED --> UNDER_REVIEW
  SUBMITTED --> NEEDS_INFO
  UNDER_REVIEW --> NEEDS_INFO
  NEEDS_INFO --> UNDER_REVIEW
  UNDER_REVIEW --> APPROVED
  UNDER_REVIEW --> REJECTED
  NEEDS_INFO --> REJECTED
  REJECTED --> APPEALED
  APPEALED --> UNDER_REVIEW
  APPROVED --> SETTLED
```

## Data integrity

- Unique policy and claim references.
- Unique payment per claim and unique settlement reference.
- Unique idempotency key scoped to the settle operation.
- Transactional claim decision and settlement with version checks.
- Immutable-by-application audit events for important state transitions.
- Policy ownership checked before policyholder access; claim ownership checked before evidence and appeal access.
