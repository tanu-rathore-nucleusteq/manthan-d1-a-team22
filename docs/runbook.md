# ReturnRight runbook

For whoever is on call. When an alert fires, find its section below: each one says what the alert means, who is affected, how to confirm it, how to fix it and how to check it is fixed. Commands run from the repository root with the stack started by `docker compose up --build`. In Windows PowerShell, type `curl.exe` instead of `curl`.

## Where to look

| What | Where |
|---|---|
| Dashboard | Grafana, http://localhost:3000: "ReturnRight: refunds and payment gateway" opens by default, no sign-in needed |
| Alerts | Prometheus, http://localhost:9090/alerts, and the "Alerts firing or pending" table at the bottom of the dashboard |
| Is everything up? | `docker compose ps` (every service `healthy`) |
| API readiness | `curl http://localhost:8000/api/v1/health/ready` → `status` is `ok`, `degraded` (gateway down, returns still work) or `down` (database down, HTTP 503) |
| Gateway and its fault switches | `curl http://localhost:8001/health` and `curl http://localhost:8001/admin/faults` |
| Failed refunds | Finance screen, or `GET /api/v1/finance/refunds?status=failed` as `finance1` |
| One user's error | Every error body and response carries `request_id`; run `docker compose logs api \| grep <request_id>` |
| Logs | `docker compose logs -f api` (one JSON line per request: method, path, status, duration_ms, request_id) |
| Money check | `docker compose exec db psql -U returnright -c "SELECT * FROM v_ledger_check"` must return 0 rows |

## Metrics

Prometheus scrapes `GET /metrics` on the API and the gateway every 15 seconds (`deploy/prometheus/prometheus.yml`).

| Metric | Labels | Meaning |
|---|---|---|
| `returnright_refunds_total` | `result`: `paid`, `failed`, `declined`, `already_paid`; `method` | One count per refund payment attempt. `already_paid` is a double click or retry on a paid refund: nothing is sent |
| `returnright_gateway_request_seconds` | `outcome`: `ok`, `error` (5xx), `timeout`, `unreachable` | Time for each HTTP call from the API to the gateway, retries included |
| `returnright_returns_created_total` | | Returns created by customers |
| `http_requests_total`, `http_request_duration_seconds` | `handler`, `method`, `status` | Every API request except `/metrics` and the health checks |
| `gateway_payments_total` | `result`: `succeeded`, `replayed`, `outage`, `bank_error`, `key_reused` | Payments as the gateway sees them |
| `gateway_idempotent_replays_total` | | Repeated idempotency keys answered with the first payment |

**Refund success rate** = paid / (paid + failed + declined) over 5 minutes. **Gateway latency** is the 95th percentile of `returnright_gateway_request_seconds`.

## Alerts

The rules live in `deploy/prometheus/alerts.yml`, and their tests in `deploy/prometheus/alerts.test.yml`. There is no Alertmanager: alerts show in Prometheus and on the dashboard. Every alert clears by itself once its condition has been false for one evaluation. Rate-based alerts therefore clear about 5 minutes after the last failure, once the failures leave the window.

### RefundSuccessRateLow

- **Severity:** critical. **Fires when** fewer than 90% of refunds were paid in the last 5 minutes (at least 3 tried), for 1 minute.
- **Impact:** customers aren't getting their money. Their refunds wait as `failed` in the finance list; nothing is lost and nothing is paid twice.
- **Check:**
  1. Which result is rising? Look at "Refunds per minute by result" on the dashboard. `failed` points at the gateway: go to [PaymentGatewayErrors](#paymentgatewayerrors) or [PaymentGatewayDown](#paymentgatewaydown). `declined` means the gateway answered but refused to pay.
  2. Run `curl http://localhost:8001/admin/faults`. Any switch on (`down: true`, `error_rate` above 0) explains it.
- **Fix:** fix the gateway (see the two sections above), then retry every failed refund:
  - From the finance screen.
  - Or with `POST /api/v1/finance/refunds/{refund_id}/pay` and an `Idempotency-Key` header.
  - Or in one go: `docker compose exec api python -m scripts.drill_refunds --retry-failed`.

  The gateway key is always `refund-<return_item_id>`, so a retry can never pay twice.
- **Confirm:**
  - `GET /api/v1/finance/refunds?status=failed` is empty.
  - The affected returns are `refunded`.
  - `v_ledger_check` returns 0 rows.
  - The alert clears within about 5 minutes.

### PaymentGatewayErrors

- **Severity:** critical. **Fires when** more than 20% of the API's calls to the gateway in the last 5 minutes answered 5xx, timed out or couldn't connect, for 1 minute.
- **Impact:** refunds to the original payment method fail after the API's 2 automatic retries. Store credit refunds don't use the gateway and still work.
- **Check:**
  1. Look at "Gateway calls per minute by outcome" on the dashboard.
     - `error` means the gateway answers 503 (outage switch) or 502 (bank errors).
     - `timeout` or `unreachable` means it isn't answering at all.
  2. Run `curl http://localhost:8001/admin/faults` and `docker compose logs --tail 50 gateway`.
- **Fix:**
  - If a fault switch is on (a drill), turn every switch off:

    ```bash
    curl -X POST http://localhost:8001/admin/faults -H "Content-Type: application/json" -d '{"latency_ms": 0, "error_rate": 0, "down": false}'
    ```

  - Otherwise restart the gateway with `docker compose restart gateway`.

  Then retry the failed refunds as in [RefundSuccessRateLow](#refundsuccessratelow).
- **Confirm:** the `ok` line is back and `error` is at 0. A new refund pays in under a second.

### PaymentGatewaySlow

- **Severity:** warning. **Fires when** the slowest 5% of gateway calls take more than 1 second, for 5 minutes. The API gives up on a call after 2 seconds.
- **Impact:** refunds are slow. Above 2 seconds they time out and are retried with the same key. A payment that timed out on our side was still recorded by the gateway, so the retry gets the same answer back, not a second payment.
- **Check:** look at "Gateway latency" on the dashboard and at `latency_ms` in `curl http://localhost:8001/admin/faults`.
- **Fix:** set `latency_ms` back to 0 (a drill), or restart the gateway. Retry any refunds that failed.
- **Confirm:** p95 on the dashboard is back under 1 second.

### PaymentGatewayDown

- **Severity:** critical. **Fires when** Prometheus can't scrape the gateway for 1 minute: the container is stopped, crashed or unreachable.
- **Impact:** every refund to the original payment method fails until it is back.
- **Check:** run `docker compose ps gateway` and `docker compose logs --tail 50 gateway`. The dashboard's "Payment gateway" tile shows Down.
- **Fix:** run `docker compose up -d gateway`, or `docker compose restart gateway`. If it keeps crashing, check that the database is healthy, because the gateway stores its keys there. Then retry the failed refunds.
- **Confirm:** the tile shows Up, `curl http://localhost:8001/health` answers `ok`, and the failed list is empty.

### ReturnRightApiDown

- **Severity:** critical. **Fires when** Prometheus can't scrape the API for 1 minute.
- **Impact:** nobody can use the portal: customers, warehouse, finance and the manager.
- **Check:** run `docker compose ps api` and `docker compose logs --tail 100 api`. A failed migration or seed shows at the top of the log.
- **Fix:** run `docker compose up -d api`. If the database is down, see [Database down](#database-down) first.
- **Confirm:** readiness is `ok` and a test order lookup works (`ORD-DEMO-01`, `asha.verma@example.com`).

## Incidents without an alert

### Database down

- **Signs:**
  - Readiness returns HTTP 503 with `"database": "down"`.
  - Every screen shows "Something went wrong on our side" (`internal_error`).
  - `docker compose ps` shows `db` unhealthy or exited.
- **Do:** run `docker compose start db` (or `docker compose restart db`) and wait until it is healthy. If the API keeps failing, also run `docker compose restart api`.
- **Confirm:** readiness is `ok`, the warehouse queue loads, and a test order lookup works.

### One customer or agent reports an error

1. Ask for the message on screen and the time. Error responses carry a `request_id`, which the browser's network tab shows in the `X-Request-ID` header.
2. Run `docker compose logs api | grep <request_id>` to see the request and any stack trace (`"level": "ERROR"`).
3. Errors with a `code` such as `item_not_eligible`, `invalid_transition` or `already_received` are expected answers, not faults; explain them to the user.

## The drill: break the gateway on purpose

This checks that the alert fires, the dashboard shows the outage and the steps above fix it. It adds returns to the demo data; reset afterwards with `docker compose exec api python -m scripts.seed` if needed.

1. Send some healthy refunds so there is a baseline: `docker compose exec api python -m scripts.drill_refunds --count 4`. All should be paid.
2. Wait 30 seconds (two scrapes). Then break the gateway:

   ```bash
   curl -X POST http://localhost:8001/admin/faults -H "Content-Type: application/json" -d '{"latency_ms": 0, "error_rate": 0, "down": true}'
   ```

3. Send refunds while it is down: `docker compose exec api python -m scripts.drill_refunds --count 6`. All should fail and wait in the failed list.
4. Watch http://localhost:9090/alerts and the dashboard. RefundSuccessRateLow and PaymentGatewayErrors go to pending within about 30 seconds, and to firing about a minute later.
5. Follow [PaymentGatewayErrors](#paymentgatewayerrors): turn the switch off, retry the failed refunds (`--retry-failed`), run the money check.
6. Watch the alerts clear, about 5 minutes after the last failure.
7. Write what happened in the drill log below.

Other drills use the same switches: `{"error_rate": 0.5}` (half the calls answer 502), `{"latency_ms": 2500}` (slower than the API's timeout), or `docker compose stop gateway` (PaymentGatewayDown).

### Drill log

**2026-11-30, gateway outage (times UTC)**

| Time | What happened |
|---|---|
| 07:44:15 | Baseline: 4 refunds paid |
| 07:44:27 | Outage switch on; 6 refunds failed by 07:44:38 |
| 07:44:45 to 07:48:39 | **No alert fired.** Prometheus showed `failed` = 6, but `increase()` over 5 minutes was 0 |
| | Cause: a labelled counter only appears when first incremented. All 6 failures happened between two scrapes, so Prometheus first saw `failed` already at 6, with no earlier value to compare with. Fix: every result and outcome series is created at 0 at start-up (`observability/metrics.py`, `mock_gateway/metrics.py`), with tests |
| 07:51 | API and gateway rebuilt with the fix; restarting the gateway turned the switch off. The 6 failed refunds were retried and paid |
| 07:52:15 | Outage switch on again; 6 refunds failed by 07:52:24 |
| 07:53:02 | RefundSuccessRateLow and PaymentGatewayErrors pending |
| 07:54:04 | Both firing, 1 min 49 s after the break. Dashboard: refund success rate 25.0% (`docs/evidence/sre-drill-gateway-down.png`) |
| 07:54:47 | Switch off; the 6 failed refunds were retried and paid by 07:54:51. `v_ledger_check`: 0 rows |
| 07:57:53 | Both alerts cleared: 5 min 29 s after the last failure, 3 min 6 s after the fix |

Nothing was paid twice: every retry used the refund's own key, and the ledger check found no mismatch.

## After any incident or drill

- Turn every fault switch off and check that readiness is `ok`.
- Run the money check: `v_ledger_check` returns 0 rows.
- Reset the demo data if needed: `docker compose exec api python -m scripts.seed`. This deletes and reloads all data.
- Write the timeline, cause and fix in `docs/rca.md`.
