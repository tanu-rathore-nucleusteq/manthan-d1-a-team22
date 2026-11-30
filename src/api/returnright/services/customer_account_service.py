"""Customer accounts: sign-in with the order email and a password, then the customer's own
profile, orders (with how many items can still be returned) and returns. Signing in is optional;
the order number and email still work on their own.
"""

from sqlalchemy.orm import Session

from returnright.core.config import Settings
from returnright.core.exceptions import InvalidCredentialsError
from returnright.core.login_throttle import LoginThrottle
from returnright.core.security import create_customer_token, unknown_user_hash, verify_password
from returnright.dtos.internal.auth import CurrentCustomer
from returnright.dtos.responses.account import (
    CustomerOrderResponse,
    CustomerProfileResponse,
    CustomerReturnResponse,
)
from returnright.dtos.responses.auth import CustomerTokenResponse
from returnright.mappers.account_mapper import (
    to_customer_order,
    to_customer_profile,
    to_customer_return,
)
from returnright.models.customer import Customer
from returnright.repositories.customer_repository import CustomerRepository
from returnright.repositories.order_repository import OrderRepository
from returnright.repositories.return_repository import ReturnRepository
from returnright.services.order_service import decide_items
from returnright.utils.clock import Clock

SIGN_IN_FAILED = "Wrong email or password."


class CustomerAccountService:
    def __init__(
        self, session: Session, settings: Settings, clock: Clock, throttle: LoginThrottle
    ) -> None:
        self._settings = settings
        self._clock = clock
        self._throttle = throttle
        self._customers = CustomerRepository(session)
        self._orders = OrderRepository(session)
        self._returns = ReturnRepository(session)

    def login(self, email: str, password: str) -> CustomerTokenResponse:
        key = email.lower()
        now = self._clock.now()
        self._throttle.check(key, now)
        customer = self._customers.find_by_email(email)
        if customer is None or customer.password_hash is None:
            # Same work and the same answer as a wrong password, so emails can't be probed.
            verify_password(password, unknown_user_hash())
            self._throttle.record_failure(key, now)
            raise InvalidCredentialsError(SIGN_IN_FAILED)
        if not verify_password(password, customer.password_hash):
            self._throttle.record_failure(key, now)
            raise InvalidCredentialsError(SIGN_IN_FAILED)

        self._throttle.reset(key)
        token = create_customer_token(CurrentCustomer(customer.customer_id), self._settings, now)
        return CustomerTokenResponse(
            access_token=token,
            expires_in=self._settings.customer_jwt_expire_minutes * 60,
            full_name=customer.full_name,
            email=customer.email,
        )

    def profile(self, current: CurrentCustomer) -> CustomerProfileResponse:
        return to_customer_profile(self._customer(current))

    def orders(self, current: CurrentCustomer) -> list[CustomerOrderResponse]:
        """Eligibility comes from the same engine as the order lookup; items already in a
        return don't count as returnable."""
        orders = self._orders.for_customer(self._customer(current).customer_id)
        item_ids = [item.order_item_id for order in orders for item in order.items]
        returned = self._returns.order_items_already_returned(item_ids) if item_ids else set()
        responses = []
        for order in orders:
            decisions = decide_items(order, self._clock)
            returnable = sum(
                1
                for item in order.items
                if decisions[item.order_item_id].eligible and item.order_item_id not in returned
            )
            responses.append(to_customer_order(order, returnable))
        return responses

    def returns(self, current: CurrentCustomer) -> list[CustomerReturnResponse]:
        customer = self._customer(current)
        return [to_customer_return(r) for r in self._returns.for_customer(customer.customer_id)]

    def _customer(self, current: CurrentCustomer) -> Customer:
        """The token's customer. A token for a customer that no longer has an account is
        treated like a wrong password."""
        customer = self._customers.get(current.customer_id)
        if customer is None or customer.password_hash is None:
            raise InvalidCredentialsError(SIGN_IN_FAILED)
        return customer
