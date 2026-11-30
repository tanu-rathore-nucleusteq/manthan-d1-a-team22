"""Finds an order by number and email and runs the eligibility engine on its items."""

from returnright.core.exceptions import NotOnYourAccountError, OrderNotFoundError
from returnright.domain.eligibility import EligibilityDecision, decide_eligibility
from returnright.dtos.internal.auth import CurrentCustomer
from returnright.dtos.responses.orders import OrderLookupResponse
from returnright.interfaces.repositories import OrderReader
from returnright.mappers.order_mapper import to_order_lookup_response
from returnright.models.order import Order
from returnright.models.return_request import ReturnRequest
from returnright.utils.clock import Clock, to_utc_date


def decide_items(order: Order, clock: Clock) -> dict[int, EligibilityDecision]:
    """BR 1.2: innerwear and perishables are never returnable; every other item gets its
    category's window (10 days for electronics, otherwise the standard 30 days), counted from
    the delivery date. A mixed basket is decided per item. Keyed by order_item_id; used by the
    lookup and again when a return is created, so both always agree.
    """
    today = clock.today()
    delivered_on = to_utc_date(order.delivered_at)
    decisions = {}
    for item in order.items:
        category = item.product.category
        decisions[item.order_item_id] = decide_eligibility(
            delivered_on,
            today,
            category=category.name,
            is_returnable=category.is_returnable,
            window_days=category.return_window_days,
        )
    return decisions


def ensure_on_account(owned: Order | ReturnRequest, customer: CurrentCustomer | None) -> None:
    """The order number (or return code) and email prove ownership. A signed-in customer can
    only use their own orders and returns, so the account never acts for someone else; a guest
    is not checked further.
    """
    if customer is not None and customer.customer_id != owned.customer_id:
        raise NotOnYourAccountError("return" if isinstance(owned, ReturnRequest) else "order")


class OrderService:
    def __init__(self, orders: OrderReader, clock: Clock) -> None:
        self._orders = orders
        self._clock = clock

    def lookup(
        self, order_number: str, email: str, customer: CurrentCustomer | None = None
    ) -> OrderLookupResponse:
        order = self._orders.find_by_number_and_email(order_number, email)
        if order is None:
            raise OrderNotFoundError()
        ensure_on_account(order, customer)
        return to_order_lookup_response(order, decide_items(order, self._clock))
