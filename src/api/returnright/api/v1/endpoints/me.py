"""The signed-in customer's account: profile, orders that can still be returned, and returns
with their refund status. Needs a customer token from POST /auth/customer/login.
"""

from fastapi import APIRouter

from returnright.api.deps import CustomerAccountServiceDep, SignedInCustomer
from returnright.dtos.responses.account import (
    CustomerOrderResponse,
    CustomerProfileResponse,
    CustomerReturnResponse,
)
from returnright.dtos.responses.common import ErrorResponse

router = APIRouter(
    prefix="/me",
    tags=["customer: account"],
    responses={401: {"model": ErrorResponse, "description": "Not signed in as a customer"}},
)


@router.get("", response_model=CustomerProfileResponse, summary="The signed-in customer")
def get_profile(
    customer: SignedInCustomer, service: CustomerAccountServiceDep
) -> CustomerProfileResponse:
    return service.profile(customer)


@router.get(
    "/orders",
    response_model=list[CustomerOrderResponse],
    summary="My orders, newest first, with how many items can still be returned",
)
def list_my_orders(
    customer: SignedInCustomer, service: CustomerAccountServiceDep
) -> list[CustomerOrderResponse]:
    return service.orders(customer)


@router.get(
    "/returns",
    response_model=list[CustomerReturnResponse],
    summary="My returns, newest first, with status and refund status",
)
def list_my_returns(
    customer: SignedInCustomer, service: CustomerAccountServiceDep
) -> list[CustomerReturnResponse]:
    return service.returns(customer)
