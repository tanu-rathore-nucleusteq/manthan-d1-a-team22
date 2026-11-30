"""Customer, orders and returns to the signed-in customer's account responses."""

from returnright.domain.enums import RefundStatus
from returnright.dtos.responses.account import (
    CustomerOrderResponse,
    CustomerProfileResponse,
    CustomerReturnResponse,
)
from returnright.mappers.return_mapper import return_refund_total
from returnright.models.customer import Customer
from returnright.models.order import Order
from returnright.models.return_request import ReturnRequest
from returnright.utils.clock import to_utc_date

# From least to most advanced. A return shows its least advanced refund, so "paid" means every
# refund on it is paid.
REFUND_PROGRESS = (
    RefundStatus.PENDING_APPROVAL,
    RefundStatus.APPROVED,
    RefundStatus.PROCESSING,
    RefundStatus.FAILED,
    RefundStatus.PAID,
    RefundStatus.REJECTED,
)


def to_customer_profile(customer: Customer) -> CustomerProfileResponse:
    return CustomerProfileResponse(full_name=customer.full_name, email=customer.email)


def to_customer_order(order: Order, returnable_count: int) -> CustomerOrderResponse:
    return CustomerOrderResponse(
        order_number=order.order_number,
        ordered_on=to_utc_date(order.ordered_at),
        delivered_on=to_utc_date(order.delivered_at),
        total_amount=order.total_amount,
        item_count=len(order.items),
        returnable_count=returnable_count,
    )


def return_refund_status(return_request: ReturnRequest) -> RefundStatus | None:
    statuses = {item.refund.status for item in return_request.items if item.refund is not None}
    return min(statuses, key=REFUND_PROGRESS.index) if statuses else None


def to_customer_return(return_request: ReturnRequest) -> CustomerReturnResponse:
    return CustomerReturnResponse(
        return_code=return_request.return_code,
        order_number=return_request.order.order_number,
        status=return_request.status,
        item_count=len(return_request.items),
        refund_total=return_refund_total(return_request),
        refund_status=return_refund_status(return_request),
        created_at=return_request.requested_at,
    )
