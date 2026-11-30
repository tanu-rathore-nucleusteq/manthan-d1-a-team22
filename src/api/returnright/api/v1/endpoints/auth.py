"""POST /auth/login for internal roles (warehouse agent, finance reviewer, operations manager)
and POST /auth/customer/login for customers with an account.
"""

from fastapi import APIRouter

from returnright.api.deps import AnyStaff, AuthServiceDep, CustomerAccountServiceDep
from returnright.dtos.requests.auth import CustomerLoginRequest, LoginRequest
from returnright.dtos.responses.auth import CustomerTokenResponse, TokenResponse, UserResponse
from returnright.dtos.responses.common import ErrorResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Sign in and receive a JWT",
    responses={401: {"model": ErrorResponse, "description": "Wrong username or password"}},
)
def login(payload: LoginRequest, service: AuthServiceDep) -> TokenResponse:
    return service.login(payload.username, payload.password)


@router.get("/me", response_model=UserResponse, summary="The signed-in user and role")
def me(user: AnyStaff) -> UserResponse:
    return UserResponse(user_id=user.user_id, username=user.username, role=user.role)


@router.post(
    "/customer/login",
    response_model=CustomerTokenResponse,
    summary="Customer sign-in with the order email; the token works on the /me routes only",
    responses={
        401: {"model": ErrorResponse, "description": "Wrong email or password"},
        429: {"model": ErrorResponse, "description": "Too many wrong passwords for this email"},
    },
)
def customer_login(
    payload: CustomerLoginRequest, service: CustomerAccountServiceDep
) -> CustomerTokenResponse:
    return service.login(payload.email, payload.password)
