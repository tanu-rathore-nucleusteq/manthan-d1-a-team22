"""SRE metrics: every gateway call is timed by outcome, both services serve GET /metrics, and the
names the Prometheus alerts and Grafana dashboard query exist.
"""

from decimal import Decimal

import httpx
import pytest
from fastapi.testclient import TestClient
from prometheus_client import REGISTRY

from mock_gateway.config import GatewaySettings
from mock_gateway.main import create_app
from mock_gateway.store import MemoryStore
from returnright.dtos.internal.payments import GatewayPaymentRequest
from returnright.integrations import payment_gateway
from returnright.integrations.payment_gateway import HttpPaymentGateway
from returnright.interfaces.payment_gateway import GatewayUnavailableError
from returnright.main import app


@pytest.fixture(autouse=True)
def no_backoff(monkeypatch):
    monkeypatch.setattr(payment_gateway, "RETRY_BACKOFF_SECONDS", 0)


def gateway(**settings) -> TestClient:
    return TestClient(create_app(GatewaySettings(**settings), MemoryStore()))


def gateway_calls(outcome: str) -> float:
    labels = {"outcome": outcome}
    return REGISTRY.get_sample_value("returnright_gateway_request_seconds_count", labels) or 0


def request(key: str) -> GatewayPaymentRequest:
    return GatewayPaymentRequest(refund_id=7, amount=Decimal("1500.00"), idempotency_key=key)


def test_successful_gateway_call_is_timed_as_ok():
    before = gateway_calls("ok")

    HttpPaymentGateway(gateway(), max_retries=0).pay(request("refund-metrics-ok"))

    assert gateway_calls("ok") == before + 1


def test_gateway_outage_times_every_attempt_as_error():
    before = gateway_calls("error")

    with pytest.raises(GatewayUnavailableError):
        HttpPaymentGateway(gateway(down=True), max_retries=2).pay(request("refund-metrics-down"))

    assert gateway_calls("error") == before + 3


def test_unreachable_gateway_is_timed_as_unreachable():
    class Unreachable:
        def post(self, *_args, **_kwargs):
            raise httpx.ConnectError("connection refused")

    before = gateway_calls("unreachable")

    with pytest.raises(GatewayUnavailableError):
        HttpPaymentGateway(Unreachable(), max_retries=1).pay(request("refund-metrics-gone"))

    assert gateway_calls("unreachable") == before + 2


def test_api_serves_the_metrics_the_alerts_and_dashboard_use():
    body = TestClient(app).get("/metrics").text

    for name in (
        "returnright_refunds_total",
        "returnright_gateway_request_seconds",
        "returnright_returns_created_total",
        "http_requests_total",
    ):
        assert f"# TYPE {name.removesuffix('_total')}" in body


def test_gateway_counts_payments_and_replays_on_its_metrics_endpoint():
    client = gateway()
    for _ in range(2):
        client.post(
            "/payments",
            json={"refund_id": 1, "amount": "10.00"},
            headers={"Idempotency-Key": "refund-metrics-replay"},
        )

    body = client.get("/metrics").text

    assert 'gateway_payments_total{result="succeeded"}' in body
    assert 'gateway_payments_total{result="replayed"}' in body
    assert "gateway_idempotent_replays_total" in body


@pytest.mark.parametrize("result", ["paid", "failed", "declined", "already_paid"])
@pytest.mark.parametrize("method", ["original_payment", "store_credit"])
def test_every_refund_series_exists_at_start_up_so_the_first_failure_is_seen(result, method):
    labels = {"result": result, "method": method}

    assert REGISTRY.get_sample_value("returnright_refunds_total", labels) is not None


@pytest.mark.parametrize("outcome", ["ok", "error", "timeout", "unreachable"])
def test_every_gateway_outcome_exists_at_start_up(outcome):
    labels = {"outcome": outcome}

    assert (
        REGISTRY.get_sample_value("returnright_gateway_request_seconds_count", labels) is not None
    )
