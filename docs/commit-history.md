# ReturnRight commit history

How ReturnRight was built, commit by commit, grouped by area. Every commit here is on `main`; all were made on 20 Nov 2026 (times are IST).

## How to read this file

- **Scope.** The application's commits on `main`. Merge commits and commits that only updated the prompt and commit logs are left out. The full, automatic list of every commit is in [COMMITS.md](COMMITS.md).
- **Convention.** One change per commit, imperative mood, prefixed `feat`, `fix`, `test`, `docs`, `ci` or `chore`. Work went through short-lived `feature/` and `fix/` branches and a pull request into `main`.
- **Order.** Areas follow the build: foundation, data, contract, rules, flows, screens, tests, fixes, deployment. Within an area, oldest first.

## At a glance

| Who | Commits |
| --- | --- |
| Akash Ping | 55 |
| Tanu Rathore | 8 |
| Anil Vishwakarma | 6 |
| Anup Rathore | 6 |
| **Total** | **75** |

| Area | Commits |
| --- | --- |
| [Project foundation](#project-foundation) | 12 |
| [Database](#database) | 7 |
| [API contract and documentation](#api-contract-and-documentation) | 8 |
| [Planning and architecture](#planning-and-architecture) | 4 |
| [Business rules (BR 1.2)](#business-rules-br-12) | 7 |
| [Backend phase 1: every flow end to end](#backend-phase-1-every-flow-end-to-end) | 8 |
| [Backend phase 2: manager screens and operations](#backend-phase-2-manager-screens-and-operations) | 5 |
| [User interface](#user-interface) | 6 |
| [Staff accounts](#staff-accounts) | 3 |
| [Testing](#testing) | 5 |
| [Bug fixes from the feature audit](#bug-fixes-from-the-feature-audit) | 5 |
| [Deployment and CI](#deployment-and-ci) | 5 |

## Pull requests

| PR | Branch |
| --- | --- |
| #1 | `feature/application-structure` |
| #2 | `feature/database-setup` |
| #3 | `feature/api-stubs-and-db` |
| #4 | `feature/br-1.2-return-window` |
| #5 | `feature/br-1.2-electronics-window` |
| #6 | `feature/br-1.2-not-returnable` |
| #7 | `fix/align-plan-and-api-with-database` |
| #8 | `feature/user-interface` |
| #9 | `feature/br-1.2-finance-check` |
| #10 | `feature/br-1.2-grade-c-refund` |
| #11 | `feature/br-1.2-flag-frequent-returners` |
| #13 | `feature/backend-phase-1` |
| #14 | `feature/e2e-test-cases` |
| #15 | `feature/backend-phase-2` |
| #16 | `feature/user-interface` |
| #17 | `feature/staff-accounts` |
| #18 | `feature/one-command-setup` |
| #19 | `feature/user-interface` |

## Project foundation

Repository, tooling, package layout, frontend scaffold and team conventions.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `6c17bf3` | 15:26 | Akash Ping | chore: initialize repository |
| `28130d8` | 15:24 | Akash Ping | chore: add repository tooling for Black, Ruff and pytest |
| `6ce3acb` | 15:24 | Akash Ping | chore: add API package structure with layer placeholders |
| `0ca8d90` | 15:24 | Akash Ping | feat: add domain enums for returns, refunds and roles |
| `ac918ee` | 15:24 | Akash Ping | feat: add request, response and internal DTOs |
| `83cc9a1` | 15:24 | Akash Ping | chore: add API container, requirements and start script |
| `5f879ba` | 15:24 | Akash Ping | test: add test folder layout |
| `837c92e` | 15:24 | Akash Ping | docs: add API and gateway READMEs |
| `7e2da59` | 15:26 | Tanu Rathore | feat: add frontend scaffold, e2e tests and team docs |
| `16a1624` | 15:28 | Tanu Rathore | chore: ignore Node and Playwright output; accept CRLF in Prettier |
| `b26509a` | 16:00 | Anil Vishwakarma | chore: add commit and prompt logging |
| `6d97205` | 16:00 | Anil Vishwakarma | chore: keep git hooks on LF line endings |

## Database

Schema v2 with its constraints, the Compose database and the data access layer.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `2f1c119` | 15:55 | Akash Ping | feat: add database schema with return-level approval and duplicate-return guard |
| `26b4e5c` | 15:55 | Akash Ping | chore: add docker compose database that creates the tables |
| `41dbcd8` | 15:55 | Akash Ping | docs: add database setup guide |
| `e2023d7` | 15:59 | Akash Ping | chore: move database schema to db folder and drop docs folder |
| `c48c137` | 16:00 | Akash Ping | fix: load database schema from db folder in docker compose |
| `c9b4f70` | 16:00 | Anil Vishwakarma | feat: add PostgreSQL connection, settings and Alembic |
| `4750e82` | 17:08 | Akash Ping | feat: add ORM models for every table in the schema |

## API contract and documentation

Every endpoint planned and stubbed first, then aligned with the database.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `217d94b` | 16:00 | Anil Vishwakarma | feat: add API stubs and response models for all 27 endpoints |
| `ea67587` | 16:00 | Anil Vishwakarma | docs: add API plan and generated API documentation |
| `b4c17ec` | 16:46 | Akash Ping | fix: match enum names to database codes |
| `82fe408` | 16:47 | Akash Ping | fix: record return reason and photos per returned item |
| `32fde9e` | 16:48 | Akash Ping | fix: define duplicate-return, failed-refund and store-credit behaviour |
| `581d597` | 16:49 | Akash Ping | docs: settle API plan questions and regenerate API docs |
| `f6f5e00` | 16:57 | Akash Ping | fix: include order_item_id on returned items |
| `383d06d` | 16:57 | Akash Ping | docs: add frontend API guide |

## Planning and architecture

The plan, project rules for Claude, build phases, ADR and low-level design.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `ba31260` | 16:41 | Akash Ping | docs: add implementation plan v2 aligned with the Track A use case |
| `a9db849` | 16:42 | Akash Ping | docs: add CLAUDE.md with business rules and team decisions |
| `2cf8b77` | 17:00 | Akash Ping | docs: add backend build phases checklist |
| `b487e2a` | 17:00 | Akash Ping | docs: add idempotency ADR and low-level design with diagrams |

## Business rules (BR 1.2)

Return windows, never-returnable items, grade C, the finance threshold and frequent returners.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `d3d8d28` | 16:30 | Anup Rathore | feat: apply 30-day return window to order lookup (BR 1.2) |
| `b6d4e80` | 16:49 | Anup Rathore | feat: apply 10-day return window to electronics (BR 1.2) |
| `9cdf4be` | 16:56 | Anup Rathore | feat: refuse returns for innerwear and perishables (BR 1.2) |
| `b40f275` | 17:06 | Anup Rathore | feat: add finance approval check above 10,000 INR (BR 1.2) |
| `b604a45` | 17:09 | Anup Rathore | feat: refund 50% for grade C items (BR 1.2) |
| `8d6a141` | 17:15 | Anup Rathore | feat: flag customers with more than 3 returns in 30 days (BR 1.2) |
| `ead2f5b` | 17:08 | Akash Ping | feat: add category eligibility, state machine and refund policy rules |

## Backend phase 1: every flow end to end

Staff login, the payment gateway, returns, warehouse, refunds, finance and seed data.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `b597425` | 17:10 | Akash Ping | feat: add staff login with bcrypt passwords and role-carrying JWTs |
| `27f6590` | 15:24 | Akash Ping | feat: add mock payment gateway service structure and DTOs |
| `5c6b6db` | 17:13 | Akash Ping | feat: add mock payment gateway with idempotency keys and fault switches |
| `9b8f3f0` | 17:25 | Akash Ping | feat: add repositories, mappers and audit trail for returns and refunds |
| `33c755b` | 17:25 | Akash Ping | feat: add gateway client that retries with the same idempotency key |
| `c9b4bf8` | 17:25 | Akash Ping | feat: implement returns, warehouse inspection, refunds and finance approval |
| `0b596d4` | 17:28 | Akash Ping | feat: add seed script with demo orders and staff users |
| `936eb45` | 17:30 | Akash Ping | docs: mark phase 1 endpoints live and add local run steps |

## Backend phase 2: manager screens and operations

Dashboard and audit APIs, one error shape, request IDs, logs and history data.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `5952dcc` | 18:04 | Akash Ping | feat: add dashboard and audit endpoints for the operations manager |
| `8c034c9` | 18:04 | Akash Ping | feat: return one error shape with request ids and log requests as JSON |
| `5bee8b3` | 18:04 | Akash Ping | feat: add customer name, order number and unit price for staff screens |
| `52f552a` | 18:04 | Akash Ping | feat: seed past returns so the dashboard has history |
| `39979b9` | 18:04 | Akash Ping | docs: mark phase 2 done, add the runbook and plan phase 3 |

## User interface

Screens for all four personas, the redesign, the theme and the live API connection.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `d9e5f87` | 16:17 | Tanu Rathore | feat: build complete UI for all personas on a mock backend |
| `905f3ef` | 17:00 | Tanu Rathore | feat(web): professional UI redesign with sidebar shell and icon set |
| `75e1b94` | 17:41 | Tanu Rathore | feat: add light/dark theme toggle and drop demo environment pill |
| `aa137de` | 18:04 | Akash Ping | feat: connect the web app to the real API when VITE_USE_MOCKS is false |
| `b1a200b` | 18:13 | Tanu Rathore | feat: integrate the live ReturnRight API in the web app |
| `1d76bfb` | 18:13 | Tanu Rathore | feat: let finance reviewers read a return's detail |

## Staff accounts

The manager adds staff and switches accounts off; there is no public self sign-up.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `67cc40d` | 18:49 | Akash Ping | feat: let the operations manager add staff accounts and switch them off |
| `242ea67` | 18:49 | Akash Ping | feat: add a Team page for the manager and show the live dashboard |
| `67bf9ad` | 18:49 | Tanu Rathore | feat: add staff signup page |

## Testing

End-to-end flows on the real database, the test catalogue, load tests and staff-account cases.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `5d93084` | 17:25 | Akash Ping | test: add end-to-end tests for the return and refund flows |
| `38ec93f` | 18:03 | Anil Vishwakarma | test: add end-to-end cases for eligibility, refunds and failure modes |
| `f198bd9` | 18:04 | Akash Ping | test: cover the dashboard and audit endpoints end to end |
| `aaf375c` | 18:04 | Akash Ping | test: add Locust load test for lookup, dashboard and refunds |
| `6e09bf8` | 18:49 | Akash Ping | test: cover staff accounts, password rules and role checks |

## Bug fixes from the feature audit

Six defects found by a live run and a contract review, each fixed with a test.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `5f2bcd7` | 18:18 | Akash Ping | fix: let finance open a return's detail before deciding an approval |
| `b2fb9ae` | 18:18 | Akash Ping | fix: accept the API's return codes when tracking and scanning |
| `b3a8c18` | 18:18 | Akash Ping | fix: allow JPEG and PNG photos only and keep the return when the upload fails |
| `0b8f5f2` | 18:18 | Akash Ping | fix: say a refund is paid only when the payment went through |
| `263e531` | 18:18 | Akash Ping | fix: total every ledger entry and sign out when the staff token expires |

## Deployment and CI

One-command start with sample data, start scripts, CI and the README.

| Commit | Time | Author | Change |
| --- | --- | --- | --- |
| `fa2d50c` | 18:04 | Akash Ping | chore: run the database, gateway, API and web app with one compose command |
| `4149c84` | 18:04 | Akash Ping | ci: lint, test and build the API, gateway, web app and images |
| `51e2397` | 18:11 | Akash Ping | docs: add README with the one-command run and demo guide |
| `fe7ce99` | 18:33 | Akash Ping | feat: add start scripts that build the images, start the stack and load demo data |
| `f8d4a13` | 18:33 | Akash Ping | docs: explain the start scripts in the README |
