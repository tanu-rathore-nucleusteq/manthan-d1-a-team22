# ReturnRight prompt library

These are the prompts that built and planned ReturnRight, the Track A returns and refunds portal, in the order they were used. Each one shows the prompt as given to Claude Code and what it produced in this repository.

## How to read this file

- **Scope.** Only prompts that designed, built, verified, deployed or planned the application. Environment setup, git, commit and push prompts are left out. The raw history of every prompt, unedited, is in [PROMPTS.md](PROMPTS.md).
- **Wording.** Prompts are edited for clarity and structure. Their intent, scope and constraints are as they were sent.
- **Shape.** Each prompt states the role, the context Claude should read first, the task, the constraints and what "done" means. Claude worked plan-first: it read the context files, stated a plan, built in small verified steps and ran the tests before reporting.
- **Standing context.** Every prompt ran with [CLAUDE.md](../CLAUDE.md) loaded: stack, layer rules, domain rules, team decisions and engineering standards. The source of truth, in order, was `db/schema_v2.sql`, then `docs/api-plan.md`, then `CLAUDE.md`, then `docs/implementation-plan.md`.
- **Gaps.** Prompts from teammates' own sessions (business rules, user interface screens, the end-to-end test catalogue) were not captured by the prompt log. Add them under [Adding a prompt](#adding-a-prompt) with the same template.

## Contents

| # | Phase | Prompt | Main output |
| --- | --- | --- | --- |
| 1 | Architecture | [Backend foundation](#1-backend-foundation) | FastAPI package layout |
| 2 | Architecture | [API contract and data access](#2-api-contract-and-data-access) | 27 endpoint stubs, models, PostgreSQL connection |
| 3 | Architecture | [API reference](#3-api-reference) | `docs/api.md`, `docs/openapi.json` |
| 4 | Architecture | [Open design decisions](#4-open-design-decisions) | Per-item reasons and photos |
| 5 | Architecture | [Database design review](#5-database-design-review) | Findings against the use case |
| 6 | Architecture | [Corrected schema and local database](#6-corrected-schema-and-local-database) | `db/schema_v2.sql`, `docker-compose.yml` |
| 7 | Architecture | [Plan coverage review](#7-plan-coverage-review) | Must-fix and optional changes |
| 8 | Architecture | [Implementation plan](#8-implementation-plan) | `docs/implementation-plan.md` |
| 9 | Architecture | [Frontend API guide](#9-frontend-api-guide) | `docs/frontend-api-guide.md` |
| 10 | Architecture | [Idempotency decision and low-level design](#10-idempotency-decision-and-low-level-design) | `docs/adr/`, `docs/lld.md` |
| 11 | Development | [Backend phase 1: every flow end to end](#11-backend-phase-1-every-flow-end-to-end) | Returns, warehouse, refunds, finance, gateway, seed |
| 12 | Development | [Backend phase 2: manager screens and operations](#12-backend-phase-2-manager-screens-and-operations) | Dashboard, audit, errors, Compose, CI, load test |
| 13 | Testing | [Feature audit and bug fixing](#13-feature-audit-and-bug-fixing) | 39 live checks, 6 bugs fixed |
| 14 | Deployment | [Authentication check and containerised run](#14-authentication-check-and-containerised-run) | JWT verified, all images running |
| 15 | Deployment | [One-command start with sample data](#15-one-command-start-with-sample-data) | `scripts/start.ps1`, `scripts/start.sh` |
| 16 | Architecture | [Registration analysis](#16-registration-analysis) | Decision: no self sign-up |
| 17 | Development | [Staff account management](#17-staff-account-management) | Staff API, Team page, tests |
| 18 | Planning | [Stories, features and test-case tracker](#18-stories-features-and-test-case-tracker) | Delivery tracker workbook |
| 19 | Testing | [QR code not showing on the label](#19-qr-code-not-showing-on-the-label) | SVG namespace fix and tests |
| 20 | Development | [Label PDF and optional customer accounts](#20-label-pdf-and-optional-customer-accounts) | Label PDF, sign-in popup, My account, ADR-002 |
| 21 | Support (SRE) | [Metrics, dashboard, alerts and runbook](#21-metrics-dashboard-alerts-and-runbook) | Prometheus, Grafana, alert rules, runbook, drill |
| 22 | Development | [Signed-in customers use only their own orders](#22-signed-in-customers-use-only-their-own-orders) | 403 for another customer's order, read-only account email, sign-out resets the popup |

---

## 1. Backend foundation

**Phase:** Architecture · **Output:** the layered FastAPI package in `src/api/returnright`

```text
Role: Senior Python backend engineer.

Context: Read the shared design artifact for ReturnRight. We are building the backend
with FastAPI, Python 3.13, SQLAlchemy 2 and PostgreSQL 18.

Task: Analyse the design and set up the FastAPI project for it.

Constraints:
- Layers: endpoints (HTTP only) -> services (use cases, transactions) -> domain (pure
  rules, no I/O) and repositories (SQL only).
- Request and response models are Pydantic DTOs; endpoints never return ORM objects.

Done when: the app starts, serves /docs, and the folder layout matches the layers.
```

## 2. API contract and data access

**Phase:** Architecture · **Output:** 27 endpoint stubs with request and response models, PostgreSQL connection, settings and Alembic

```text
Role: API designer.

Context: The Track A use case, ReturnRight - Retail Returns and Refunds Portal (pasted in
full: personas, the seven must-haves, business rules, synthetic data, phase expectations),
and the folder structure on feature/application-structure.

Task:
1. Plan every API the use case needs, for the customer, warehouse agent, finance reviewer
   and operations manager.
2. Create the endpoints and their request and response models. Keep them generic so we
   can change them later.
3. Write all the PostgreSQL connection code.

Constraints:
- Do not implement business logic yet: stubs only.
- Plan the full API surface before writing any endpoint.

Done when: every planned endpoint appears in the OpenAPI schema with typed models, and the
app connects to PostgreSQL.
```

## 3. API reference

**Phase:** Architecture · **Output:** `docs/api.md`, `docs/openapi.json` and `src/api/scripts/generate_api_docs.py`

```text
Task: Create API documentation for every endpoint: method, path, who may call it, request
and response models, and whether it is implemented or still a stub.

Constraints: Generate it from the code so it cannot drift from the API.

Done when: one script regenerates both the Markdown reference and the OpenAPI file.
```

## 4. Open design decisions

**Phase:** Architecture · **Output:** reasons and photos captured per returned item, recorded in `docs/api-plan.md` and `CLAUDE.md`

```text
Context: The plan lists two decisions for the team to confirm: how return reasons are
captured and how photo upload works.

Task: Explain each decision in plain terms: the options, and what each option changes in
the database, the API and the screens. Recommend one so the team can confirm it and the
build can move on.

Done when: each decision has a recommendation the team can accept or change in one line.
```

## 5. Database design review

**Phase:** Architecture · **Output:** a list of schema changes, each tied to a rule in the use case

```text
Role: Database reviewer for a payments-adjacent system.

Context: Our proposed schema (schema.sql), its constraint tests (test_constraints.sql),
the ER diagram and the design PDF, plus the Track A use case.

Task: Review the design. Tell me whether it drifts from the use case and which changes are
needed.

Focus:
- Refund idempotency: can a refund be paid twice for one item?
- Finance approval: is the 10,000 INR threshold applied per return, with one decision?
- Store credit: is it recorded without a gateway reference?
- Return reasons and the state machine: do they cover the use case?

Done when: each finding states the problem, the rule it breaks, and the fix.
```

## 6. Corrected schema and local database

**Phase:** Architecture · **Output:** `db/schema_v2.sql` and the `db` service in `docker-compose.yml`

```text
Task:
1. Write a new SQL file with the review's changes that runs on PostgreSQL 18.
2. Create a Docker Compose file that teammates can run to start PostgreSQL in Docker and
   create every table automatically.

Constraints:
- Publish the database on port 5434 (5432 is often taken on team laptops).
- Keep the SQL outside the docs folder.
- Dummy credentials only.

Done when: `docker compose up -d db` on a clean machine creates every table and the
constraint checks pass.
```

## 7. Plan coverage review

**Phase:** Architecture · **Output:** a verdict from five independent reviewers, with must-fix and optional changes

```text
Role: A council of five reviewers (contrarian, first-principles, expansionist, outsider,
executor), then a chairman who combines their views.

Context: Our ReturnRight build plan (PDF) and the judges' Track A use case (PDF).

Question: Does the build plan cover every feature and phase deliverable in the use case?
Judge the 12 changes from the last review: which are real must-fixes for the judges, which
are optional, and what is still missing?

Done when: the verdict lists must-fixes, optional changes and gaps, with one first step.
```

## 8. Implementation plan

**Phase:** Architecture · **Output:** `docs/implementation-plan.md`, plus the agreed fixes applied in the code

```text
Task:
1. Write a new plan in docs/ with every feature change the review asked for. This plan
   drives feature implementation.
2. Then apply each of those changes in the codebase.

The plan must cover: the seven must-haves with an owner and a done-check each, business
rules and team decisions, the return state machine, failure modes, owners per score line,
tasks by role, demo seed orders, the artifacts the judges check, and a definition of done.

Done when: every change in the plan is marked done or deferred with a reason, and the
tests pass.
```

## 9. Frontend API guide

**Phase:** Architecture · **Output:** `docs/frontend-api-guide.md`

```text
Role: Backend engineer writing for the frontend developer.

Task: Create one guide with every API the web app needs, organised by screen.

Include:
- Headers per caller: X-Customer-Email for customers, a Bearer token for staff.
- The error format and what each status code means on screen.
- Enum values and their display labels.
- Demo data to test with.
- Which endpoints are live and which are still stubs.

Done when: the frontend developer can build every screen from this guide alone.
```

## 10. Idempotency decision and low-level design

**Phase:** Architecture · **Output:** `docs/adr/0001-refund-idempotency.md` and `docs/lld.md`

```text
Task: Write the architecture documents the judges expect:
1. An ADR on refund idempotency: compare an idempotency key with a unique refund per
   return item, decide, and state the consequences.
2. A low-level design with context and container diagrams, the return and refund state
   machines, the refund sequence, the ledger design and failure modes.

Constraints: Mermaid diagrams; the decision must match the schema and the code.
```

## 11. Backend phase 1: every flow end to end

**Phase:** Development · **Output:** 21 live endpoints, the mock payment gateway, the seed script and 209 passing tests

```text
Role: Senior backend engineer building to production standards.

Context: CLAUDE.md, db/schema_v2.sql, docs/implementation-plan.md and
docs/frontend-api-guide.md.

Task: Build the backend end to end, production-level, in two phases. The session may end,
so finish phase 1 completely before starting phase 2. Write the phase checklist first.

Phase 1 scope:
- Staff login: bcrypt passwords, JWT with a role claim, role checks on every staff route.
- Returns: create with an eligibility re-check, per-item photo upload, detail, timeline,
  QR label, mark shipped, frequent-returner flag.
- Warehouse: queue, scan, receive (scanning twice is safe), inspection per item.
- Refunds: one refund per item, gateway key refund-<return_item_id>, retries pay once,
  store credit to the ledger only, one ledger row per paid refund.
- Finance: approvals above 10,000 INR on the return total, one decision per return,
  retry of failed refunds.
- Mock payment gateway as a separate service with fault switches.
- Seed script: 40 products in 6 categories, 500 customers, 2,000 orders, demo orders.

Constraints:
- Every state change goes through the state machine and writes an audit row in the same
  transaction.
- Money is Decimal; no business rules in endpoints; no SQL outside repositories.
- Lock the return, then the refund; call the gateway outside the database transaction.

Done when: integration tests run every flow against the real database, a live run with
the gateway switched off and back on pays exactly once, and the ledger check view is empty.
```

## 12. Backend phase 2: manager screens and operations

**Phase:** Development · **Output:** dashboard and audit APIs, seed history, error shape, request IDs, JSON logs, full Compose stack, CI, Locust test and runbook

```text
Task: Create a branch from main and implement backend phase 2.

Scope:
- Dashboard API: return rate by category, top reasons, average cycle time, flagged
  customers, in the exact shape the web dashboard already reads.
- Audit API: filtered list and one return's history.
- Seed history so the dashboard has data on the first run.
- One error shape for every 4xx and 5xx, request IDs on every request, JSON logs.
- Docker Compose for the database, gateway, API and web app; CI; Locust; runbook.

Constraints:
- Charts are drawn by the frontend from the API's numbers. Analyse the frontend code
  and follow its current implementation.
- Move Prometheus and Grafana to phase 3 (a button on the dashboard can open Grafana).
- Change the frontend only where the implementation needs it.
- Leave refunds during a gateway outage for last.
- Work quickly: time is short.
```

## 13. Feature audit and bug fixing

**Phase:** Testing · **Output:** 39 live checks passing through the web app, and 6 bugs fixed

```text
Task: Check whether every feature in the use case is achieved. Where it is, find and fix
the bugs.

Method:
1. Run every demo flow live through the web app's proxy: eligibility boundaries, photo
   upload, label, warehouse, grades, finance approve and reject, gateway outage and retry,
   store credit, frequent returner, dashboard against a manual SQL count, audit trail,
   ledger reconciliation, error format.
2. Review the web app's API connection against the backend contract, screen by screen,
   for broken calls, wrong roles and fields the API never sends.
3. Fix each bug with a test, re-run everything, and report what was found.
```

## 14. Authentication check and containerised run

**Phase:** Deployment · **Output:** JWT verified live; frontend, backend and gateway images built and running

```text
Task:
1. Pull the latest main.
2. Confirm whether JWT authentication is implemented, and prove it live: login, token
   claims, missing token, wrong role, tampered token.
3. Build Docker images for the frontend and the backend and run them.

Done when: every container is healthy and the web app signs staff in against the real API.
```

## 15. One-command start with sample data

**Phase:** Deployment · **Output:** `scripts/start.ps1`, `scripts/start.sh` and README instructions

```text
Task: On a new branch from main, create a Docker Compose setup or a script that builds the
frontend and backend images, runs them, and fills the database with sample data.

Requirements:
- Works on Windows PowerShell and on Bash.
- Checks that Docker is running; creates .env from .env.example when missing.
- Waits until every container is healthy, then prints row counts per table, the URLs and
  the demo sign-ins.
- Options to reload fresh sample data and to stop while keeping the data.
```

## 16. Registration analysis

**Phase:** Architecture · **Output:** the decision to keep customers sign-in free and have managers create staff accounts

```text
Questions:
1. Does the application have sign-up or sign-in? Was registration mentioned anywhere in
   the documentation or the plan?
2. Should users be able to register? If so, what should the flow be?

Answer with a recommendation, the security reasoning, the flow per user type, and options
ranked by value and effort for the time left.
```

## 17. Staff account management

**Phase:** Development · **Output:** `GET`, `POST` and `PATCH /api/v1/staff`, the Team page and the tests

```text
Task: Implement the recommended option: the operations manager adds staff accounts and
switches them off.

Backend:
- List staff, add an account with a temporary password, switch an account off or on.
- Operations manager only. No self sign-up.
- Password of at least 10 characters with a letter and a number.
- The email, and the part before its @, must be unique (409 otherwise).
- A manager cannot switch off their own account. Every change writes an audit row.

Frontend:
- A Team page in the manager's menu with an add form and the staff list, in the style of
  the existing screens; the same rules checked in the browser before sending.

Tests: add test cases for the new feature.
```

## 18. Stories, features and test-case tracker

**Phase:** Planning · **Output:** the ReturnRight Delivery Tracker workbook (Summary, Backlog, Features, Test cases), downloadable as .xlsx

```text
Role: Delivery lead preparing the stories deliverable for the judges.

Context: docs/implementation-plan.md (the must-haves and tasks by role), the code merged
to main and the automated tests.

Task: Create an Excel workbook that contains:
1. Every implemented feature, backend and frontend.
2. The backend test cases we implemented, each with its expected result and the
   automated test that covers it.
3. Stories from the plan, with subtasks where needed.

Assignees: Akash Ping, Tanu Rathore, Anil Vishwakarma and Anup Rathore, selectable on
every task. Divide the tasks equally between the four.

Constraints: Professional but not overkill. Publish it as a shared artifact that
downloads as Excel.
```

## 19. QR code not showing on the label

**Phase:** Testing · **Output:** `services/label_service.py` returns a standalone SVG; `tests/api/unit/test_label_service.py`

```text
Context: On the live app, the label page for return RR-5SUBF3PA shows a broken image
where the QR code should be (screenshot attached). It works in mock mode.

Task: Find why the QR code is not generated and fix it.

Done when: the label page shows the QR code against the real API, a test guards the
cause, and the full suite passes.
```

## 20. Label PDF and optional customer accounts

**Phase:** Development · **Output:** `GET /returns/{code}/label.pdf`, `POST /auth/customer/login`, `GET /me`, `/me/orders`, `/me/returns`, the sign-in popup, the My account page, ADR-002 and tests

```text
Run a council on this first: five advisors with different angles, an anonymous peer
review, then a chairman's verdict.

Task:
1. When the QR label is generated for the first time, download it as a PDF
   automatically.
2. Add customer login. The flow stays the same: the customer enters the order number
   and email, and on continue, if they are not signed in, a login popup opens. After
   signing in, the flow continues as today. Same for tracking a return.
3. A signed-in customer gets a page listing every order they can still return and every
   return with its refund status. Clicking an order fills in the order number, and the
   current flow continues without asking to sign in again.

Constraints: Commit everything on one fix branch; don't push yet.
```

## 21. Metrics, dashboard, alerts and runbook

**Phase:** Support (SRE) · **Output:** `/metrics` on the API and gateway, `deploy/prometheus` (rules and promtool tests), `deploy/grafana` (dashboard), Prometheus and Grafana in Compose, `scripts/drill_refunds.py`, `docs/runbook.md` and a drill log

```text
Context: the Track A use case document (attached), Support (SRE) phase: metrics for
refund success rate and gateway latency, a dashboard, an alert and a runbook. Claude
drafts the runbook and a first alert rule; the team tests it by breaking the gateway.

Task: Implement the SRE part and create the runbook. Explain what a runbook is first.

Done when: Prometheus and Grafana start with Docker Compose, the alert fires when the
gateway is broken on purpose and clears after the runbook steps, and the drill is
recorded.
```

## 22. Signed-in customers use only their own orders

**Phase:** Development · **Output:** 403 `not_on_your_account` on order lookup, return creation and return detail for a signed-in customer, read-only account email and sign-in or sign-out links on both forms, sign-out resetting the guest choice, tests E2E-40 and E2E-41, ADR-002 updated

```text
Context: the optional customer accounts from prompt 20. Signed in as Asha, I can still
start a return on Rohan's order by typing his order number and email. After choosing
"Continue without signing in", tracking doesn't ask again.

Task: Explain why, ask the LLM Council whether the flow is correct, then make the
changes it recommends.

Constraints: The order number and email must keep working for guests. Don't push.

Done when: a signed-in customer is refused another customer's order and return on the
server, with a test, and signing out asks again before the next return or tracking.
```

---

## Adding a prompt

Copy this template for a prompt that is missing, such as one from a teammate's session.

````markdown
## N. Short name

**Phase:** Architecture | Development | Testing | Deployment · **Output:** files or results

```text
Role: who Claude should act as.

Context: what to read first (files, links, pasted documents).

Task: what to build or decide, as numbered steps when there are several.

Constraints: rules, scope limits, things not to change.

Done when: how to check that it worked.
```
````
