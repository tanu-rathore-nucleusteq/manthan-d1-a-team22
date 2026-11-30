"""Prometheus metrics: refunds_total by result, gateway_request_seconds histogram,
returns_created_total. Served at GET /metrics with the HTTP request metrics.

Refund results: `paid`, `failed` (gateway unreachable or erroring after the retries),
`declined` (the gateway answered but did not pay) and `already_paid` (a double click or retry on
a paid refund, so nothing was sent). Refund success rate = paid / (paid + failed + declined).
"""

from prometheus_client import Counter, Histogram

from returnright.domain.enums import RefundMethod

REFUNDS = Counter(
    "returnright_refunds",
    "Refund payment attempts by result and refund method.",
    ["result", "method"],
)
GATEWAY_REQUEST_SECONDS = Histogram(
    "returnright_gateway_request_seconds",
    "Time for one HTTP call to the payment gateway, by outcome (ok, error, timeout, unreachable).",
    ["outcome"],
    buckets=(0.05, 0.1, 0.25, 0.5, 1, 2, 5),
)
RETURNS_CREATED = Counter("returnright_returns_created", "Returns created by customers.")

REFUND_RESULTS = ("paid", "failed", "declined", "already_paid")
GATEWAY_OUTCOMES = ("ok", "error", "timeout", "unreachable")

# Every series exists at 0 from start-up. Otherwise a series first appears already counting
# (say failed=6 when six refunds failed between two scrapes), and increase() and rate() miss it,
# so the alerts would stay quiet during a real outage.
for _result in REFUND_RESULTS:
    for _method in RefundMethod:
        REFUNDS.labels(result=_result, method=_method.value)
for _outcome in GATEWAY_OUTCOMES:
    GATEWAY_REQUEST_SECONDS.labels(outcome=_outcome)


def record_refund(result: str, method: RefundMethod) -> None:
    REFUNDS.labels(result=result, method=method.value).inc()


def observe_gateway_call(outcome: str, seconds: float) -> None:
    GATEWAY_REQUEST_SECONDS.labels(outcome=outcome).observe(seconds)
