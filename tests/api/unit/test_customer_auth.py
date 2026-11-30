"""Customer accounts: customer and staff tokens never pass for each other, repeated wrong
passwords lock the email for a while, and a return shows its least advanced refund.
"""

from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import jwt
import pytest
from fastapi.testclient import TestClient

from returnright.core.config import get_settings
from returnright.core.exceptions import TooManyLoginAttemptsError
from returnright.core.login_throttle import LoginThrottle
from returnright.core.security import (
    create_access_token,
    create_customer_token,
    decode_access_token,
    decode_customer_token,
)
from returnright.domain.enums import RefundStatus, Role
from returnright.dtos.internal.auth import CurrentCustomer, CurrentUser
from returnright.main import app
from returnright.mappers.account_mapper import return_refund_status

NOW = datetime(2026, 11, 30, 10, 0, tzinfo=UTC)
client = TestClient(app)


def customer_token() -> str:
    return create_customer_token(CurrentCustomer(customer_id=42), get_settings(), datetime.now(UTC))


def staff_token() -> str:
    user = CurrentUser(user_id=1, username="manager1", role=Role.OPS_MANAGER)
    return create_access_token(user, get_settings(), datetime.now(UTC))


def test_customer_token_names_the_customer():
    assert decode_customer_token(customer_token(), get_settings()).customer_id == 42


def test_customer_token_is_refused_as_a_staff_token():
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(customer_token(), get_settings())


def test_staff_token_is_refused_as_a_customer_token():
    with pytest.raises(jwt.InvalidTokenError):
        decode_customer_token(staff_token(), get_settings())


def test_expired_customer_token_is_refused():
    issued = datetime.now(UTC) - timedelta(minutes=get_settings().customer_jwt_expire_minutes + 1)
    token = create_customer_token(CurrentCustomer(customer_id=42), get_settings(), issued)

    with pytest.raises(jwt.ExpiredSignatureError):
        decode_customer_token(token, get_settings())


@pytest.mark.parametrize(
    "path", ["/api/v1/dashboard", "/api/v1/warehouse/returns", "/api/v1/staff", "/api/v1/audit"]
)
def test_customer_token_on_a_staff_route_is_401(path):
    response = client.get(path, headers={"Authorization": f"Bearer {customer_token()}"})

    assert response.status_code == 401


@pytest.mark.parametrize("path", ["/api/v1/me", "/api/v1/me/orders", "/api/v1/me/returns"])
def test_account_routes_refuse_no_token_and_staff_tokens_with_401(path):
    staff = client.get(path, headers={"Authorization": f"Bearer {staff_token()}"})

    assert client.get(path).status_code == 401
    assert staff.status_code == 401


def test_fifth_wrong_password_locks_the_email():
    throttle = LoginThrottle(max_failures=5, window=timedelta(minutes=15))
    for minute in range(5):
        throttle.check("asha@example.com", NOW + timedelta(minutes=minute))
        throttle.record_failure("asha@example.com", NOW + timedelta(minutes=minute))

    with pytest.raises(TooManyLoginAttemptsError):
        throttle.check("asha@example.com", NOW + timedelta(minutes=5))
    throttle.check("rohan@example.com", NOW + timedelta(minutes=5))


def test_locked_email_opens_again_when_the_oldest_failure_leaves_the_window():
    throttle = LoginThrottle(max_failures=2, window=timedelta(minutes=15))
    throttle.record_failure("asha@example.com", NOW)
    throttle.record_failure("asha@example.com", NOW + timedelta(minutes=1))

    throttle.check("asha@example.com", NOW + timedelta(minutes=15))


def test_successful_sign_in_clears_earlier_failures():
    throttle = LoginThrottle(max_failures=2, window=timedelta(minutes=15))
    throttle.record_failure("asha@example.com", NOW)
    throttle.reset("asha@example.com")
    throttle.record_failure("asha@example.com", NOW)

    throttle.check("asha@example.com", NOW)


def with_refunds(*statuses: RefundStatus | None) -> SimpleNamespace:
    items = [
        SimpleNamespace(refund=SimpleNamespace(status=status) if status else None)
        for status in statuses
    ]
    return SimpleNamespace(items=items)


@pytest.mark.parametrize(
    ("statuses", "shown"),
    [
        ((None,), None),
        ((RefundStatus.PAID, RefundStatus.PAID), RefundStatus.PAID),
        ((RefundStatus.PAID, RefundStatus.PENDING_APPROVAL), RefundStatus.PENDING_APPROVAL),
        ((RefundStatus.PAID, RefundStatus.FAILED), RefundStatus.FAILED),
        ((RefundStatus.PAID, None), RefundStatus.PAID),
    ],
)
def test_return_shows_its_least_advanced_refund(statuses, shown):
    assert return_refund_status(with_refunds(*statuses)) == shown
