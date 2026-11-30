"""The signed-in customer's account: profile, orders and returns."""

from datetime import date, datetime

from returnright.domain.enums import RefundStatus, ReturnStatus
from returnright.dtos.base import Money, ResponseDTO


class CustomerProfileResponse(ResponseDTO):
    full_name: str
    email: str


class CustomerOrderResponse(ResponseDTO):
    """One order; returnable_count items can still be returned (eligible and not returned yet)."""

    order_number: str
    ordered_on: date
    delivered_on: date | None
    total_amount: Money
    item_count: int
    returnable_count: int


class CustomerReturnResponse(ResponseDTO):
    """One return; refund_status is the least advanced refund among its items."""

    return_code: str
    order_number: str
    status: ReturnStatus
    item_count: int
    refund_total: Money | None = None
    refund_status: RefundStatus | None = None
    created_at: datetime
