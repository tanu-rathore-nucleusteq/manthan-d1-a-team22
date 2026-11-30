"""Prometheus metrics: payments_total by result, idempotent_replays_total, request latency.
Served at GET /metrics.

Payment results: `succeeded` (paid now), `replayed` (a repeated key got the first answer back),
`outage` (503, the down switch), `bank_error` (502, the error-rate switch) and `key_reused`
(409, the key was used for a different payment).
"""

from prometheus_client import Counter, Histogram

PAYMENTS = Counter("gateway_payments", "Payment requests by result.", ["result"])
# Every result exists at 0 from start-up, so the first outage after a restart shows in rate().
for _result in ("succeeded", "replayed", "outage", "bank_error", "key_reused"):
    PAYMENTS.labels(result=_result)
IDEMPOTENT_REPLAYS = Counter(
    "gateway_idempotent_replays", "Repeated idempotency keys answered with the first payment."
)
PAYMENT_SECONDS = Histogram(
    "gateway_payment_seconds",
    "Time to answer POST /payments, including any simulated latency.",
    buckets=(0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5),
)
